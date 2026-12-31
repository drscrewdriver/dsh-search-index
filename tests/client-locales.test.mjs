#!/usr/bin/env node
/**
 * The locale dictionaries stay internally consistent (0.4 line: 58 live keys,
 * 10 locales). No DRSC-era keys remain; every placeholder matches zh.
 */
import assert from 'node:assert/strict'
import test from 'node:test'

const { NS, zh, en, dictionaries, translate } = await import('../src/client/locales.ts')
const PLACEHOLDER = /\{(\w+)\}/gu
const placeholders = (s) => [...String(s).matchAll(PLACEHOLDER)].map(m => m[1]).sort()

test('namespace is the settings namespace', () => {
  assert.equal(NS, 'switch-search')
})

test('en never invents a key zh does not own', () => {
  const zhKeys = new Set(Object.keys(zh))
  const strays = Object.keys(en).filter(k => !zhKeys.has(k))
  assert.deepEqual(strays, [], 'en has keys missing from zh: ' + strays.join(', '))
})

test('no dictionary value is empty and every locale covers every zh key', () => {
  const zhKeys = Object.keys(zh)
  assert.ok(zhKeys.length >= 50, 'the live key set shrank unexpectedly: ' + zhKeys.length)
  for (const [locale, dict] of Object.entries(dictionaries)) {
    for (const key of zhKeys) {
      assert.ok(typeof dict[key] === 'string' && dict[key].length > 0, locale + '.' + key + ' is missing or empty')
    }
  }
})

test('no DRSC-era strings remain in any dictionary', () => {
  for (const [locale, dict] of Object.entries(dictionaries)) {
    for (const [key, value] of Object.entries(dict)) {
      assert.ok(!/DRSC|drsc|reference-session-collector|drs-http|drs-not-activated/i.test(String(value)),
        locale + '.' + key + ' still mentions reference session collector: ' + String(value).slice(0, 60))
    }
  }
})

test('every translated value keeps the zh placeholder set', () => {
  const problems = []
  for (const [locale, dict] of Object.entries(dictionaries)) {
    for (const [key, value] of Object.entries(dict)) {
      const expected = placeholders(zh[key])
      const actual = placeholders(value)
      if (JSON.stringify(expected) !== JSON.stringify(actual)) {
        problems.push(locale + '.' + key + ': zh ' + JSON.stringify(expected) + ' vs ' + JSON.stringify(actual))
      }
    }
  }
  assert.deepEqual(problems, [], 'placeholder mismatches')
})

test('the 0.4 official-line keys exist in all locales', () => {
  for (const key of ['panel.incomplete', 'panel.contentErr.archive-unavailable', 'panel.contentErr.search-unavailable']) {
    for (const [locale, dict] of Object.entries(dictionaries)) {
      assert.ok(typeof dict[key] === 'string' && dict[key].includes('{error}') === key.startsWith('panel.contentErr.'), locale + '.' + key)
    }
  }
})

test('translate interpolates known params and keeps unknown braces', () => {
  assert.equal(translate(undefined, 'panel.sessionsError', { error: 'boom' }), '读取会话列表失败：boom')
  assert.equal(translate(undefined, 'panel.sessionsError', {}), '读取会话列表失败：{error}')
  assert.ok(translate(undefined, 'hud.progress', { pulled: 2, budget: 5 }).includes('2/5'))
})

test('translate falls back zh, then key', () => {
  assert.equal(translate(undefined, 'card.title'), zh['card.title'])
  assert.equal(translate(undefined, 'key.not.in.any.dictionary'), 'key.not.in.any.dictionary')
})

test('a live locale callback wins over the built-in dictionaries', () => {
  assert.equal(translate((key) => (key === 'card.title' ? 'Suchen' : ''), 'card.title'), 'Suchen')
  assert.equal(translate(() => '', 'card.title'), zh['card.title'])
  assert.equal(translate((key) => key, 'card.title'), zh['card.title'])
})
