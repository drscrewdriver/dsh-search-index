#!/usr/bin/env node
/** 冻结命中（on_surface=0）：判档、原文选取、替换链解析与面板结构断言。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { classifyHit, originalRowText, resolveReplacementSeq, replacementJumpTarget, resolveNeedle, fetchSessionRows } from '../src/client/locate.ts'
import { dictionaries } from '../src/client/locales.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const panel = readFileSync(join(HERE, '..', 'src', 'client', 'panel.tsx'), 'utf8')

test('classifyHit marks on_surface=0 as frozen and keeps the turn-gap classes', () => {
  assert.equal(classifyHit({ onSurface: 0 }), 'frozen')
  assert.equal(classifyHit({ onSurface: 1, turnGap: 5 }), 'hot')
  assert.equal(classifyHit({ onSurface: 1, turnGap: 80 }), 'cold')
  assert.equal(classifyHit({ onSurface: 1, turnGap: 300 }), 'too-cold')
  assert.equal(classifyHit({ turnGap: 5 }), 'hot')
  assert.equal(classifyHit({}), 'unknown')
})

test('resolveNeedle still refuses shadowed rows', () => {
  const shadow = { seq: 2, on_surface: 0, text: 'a long original shadowed line' }
  assert.equal(resolveNeedle(shadow), null)
  assert.equal(resolveNeedle({ seq: 3, on_surface: 1, search_text: 'a long visible surface line' }) !== null, true)
})

test('originalRowText prefers user-visible search_text then text, null when absent', () => {
  assert.equal(originalRowText({ seq: 1, text: 'raw', search_text: 'visible' }), 'visible')
  assert.equal(originalRowText({ seq: 1, text: 'raw' }), 'raw')
  assert.equal(originalRowText({ seq: 1, text: '   ', search_text: '' }), null)
  assert.equal(originalRowText(undefined), null)
})

test('resolveReplacementSeq follows replaced_by to the surface and rejects cycles/missing rows', () => {
  const chain = [
    { seq: 2, on_surface: 0, replaced_by: 5 },
    { seq: 5, on_surface: 0, replaced_by: 9 },
    { seq: 9, on_surface: 1 },
  ]
  assert.equal(resolveReplacementSeq(chain, 2), 9)
  assert.equal(resolveReplacementSeq([{ seq: 2, on_surface: 0, replaced_by: 7 }, { seq: 7, on_surface: 1 }], 2), 7)
  assert.equal(resolveReplacementSeq([{ seq: 2, on_surface: 0, replaced_by: 5 }, { seq: 5, on_surface: 0, replaced_by: 2 }], 2), undefined)
  assert.equal(resolveReplacementSeq([{ seq: 2, on_surface: 0, replaced_by: 99 }], 2), undefined)
  assert.equal(resolveReplacementSeq([{ seq: 2, on_surface: 0 }], 2), undefined)
})

test('replacementJumpTarget derives turnGap from the surface and keeps the session hit', () => {
  const rows = [
    { seq: 2, on_surface: 0, replaced_by: 9, turn: 1 },
    { seq: 9, turn: 3, on_surface: 1, search_text: 'summary text' },
    { seq: 10, turn: 4, on_surface: 1 },
  ]
  const hit = { sessionId: 's1', title: 't', snippet: 'x', seq: 2, type: 'user', time: 1, updatedAt: 2, onSurface: 0 }
  const target = replacementJumpTarget(hit, 9, rows)
  assert.equal(target.seq, 9)
  assert.equal(target.onSurface, 1)
  assert.equal(target.turnGap, 1)
  assert.equal(target.sessionId, 's1')
  assert.equal(replacementJumpTarget(hit, 99, rows), undefined)
})

test('panel wires frozen hits to rows, original text and the replacement jump', () => {
  assert.equal(typeof fetchSessionRows, 'function')
  for (const needle of ['fetchSessionRows', 'originalRowText', 'resolveReplacementSeq', 'replacementJumpTarget', 'jumpToReplacement', "translate(t, 'frozen.original.hint')", "createElement('pre'"]) {
    assert.ok(panel.includes(needle), 'panel.tsx must contain ' + needle)
  }
  assert.ok(panel.includes("translate(t, 'frozen.badge.hint')"), 'panel must render a frozen badge tooltip')
})

test('all ten locales carry the frozen keys', () => {
  const keys = ['frozen.badge.hint', 'frozen.original.hint', 'frozen.original.loading', 'frozen.original.error', 'frozen.original.jump', 'frozen.original.noRow']
  const locales = Object.keys(dictionaries)
  assert.equal(locales.length, 10)
  for (const locale of locales) {
    for (const key of keys) {
      const value = dictionaries[locale][key]
      assert.ok(typeof value === 'string' && value.length > 0, locale + '.' + key + ' is missing')
    }
  }
})