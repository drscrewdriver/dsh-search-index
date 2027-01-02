#!/usr/bin/env node
/** Structural assertions for the frozen-hit original-text view + replacement jump. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dictionaries } from '../src/client/locales.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const read = (name) => readFileSync(join(HERE, '..', 'src', 'client', name), 'utf8')
const panel = read('panel.tsx')
const hostApi = read('host-api.ts')
const locate = read('locate.ts')

test('panel wires frozen hits to the on-demand original read and inline render', () => {
  assert.ok(panel.includes("fetchHitOriginal"), 'panel must call fetchHitOriginal')
  assert.ok(panel.includes("translate(t, 'frozen.original.hint')"), 'panel must explain the original view')
  assert.ok(panel.includes("createElement('pre'"), 'panel must render the original text in a pre block')
  assert.ok(panel.includes('jumpToReplacement'), 'panel must offer the replacement jump')
  assert.equal(panel.includes("setColdNote(translate(t, 'frozen.hint'))"), false, 'frozen click must no longer stop at the hint')
})

test('locate exposes replacementJumpTarget and host-api exposes the route', () => {
  assert.ok(locate.includes('export function replacementJumpTarget('), 'locate.ts must export replacementJumpTarget')
  assert.ok(hostApi.includes('export async function fetchHitOriginal('), 'host-api.ts must export fetchHitOriginal')
  assert.ok(hostApi.includes("'hit-original'"), 'host-api.ts must call the hit-original route')
})

test('all ten locales carry the frozen.original keys', () => {
  const keys = ['frozen.original.hint', 'frozen.original.loading', 'frozen.original.error', 'frozen.original.jump', 'frozen.original.noRow']
  const locales = Object.keys(dictionaries)
  assert.equal(locales.length, 10)
  for (const locale of locales) {
    for (const key of keys) {
      const value = dictionaries[locale][key]
      assert.ok(typeof value === 'string' && value.length > 0, locale + '.' + key + ' is missing')
    }
  }
})