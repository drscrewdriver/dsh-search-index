#!/usr/bin/env node
import assert from 'node:assert/strict'
import test from 'node:test'
import { translateRequest, searchContent, enrichTurnGaps } from '../src/host/official/search.ts'

test('translateRequest maps type chips to official fields', () => {
  assert.equal(translateRequest({ query: 'hi', types: ['all'] }, []).query.fields, undefined)
  assert.deepEqual(translateRequest({ query: 'hi', types: ['user'] }, []).query.fields, ['prompt'])
  assert.deepEqual(translateRequest({ query: 'hi', types: ['reply'] }, []).query.fields, ['response'])
  assert.deepEqual(translateRequest({ query: 'hi', types: ['tool'] }, []).query.fields, ['tool-call', 'tool-result'])
  assert.deepEqual(translateRequest({ query: 'hi' }, []).query.fields, ['prompt', 'response'])
})

test('translateRequest maps archive domain and degrades without a registry', () => {
  assert.deepEqual(translateRequest({ query: 'x', archived: 'active' }, ['a', 'b']).query.excludeSessionIds, ['a', 'b'])
  assert.deepEqual(translateRequest({ query: 'x', archived: 'archived' }, ['a', 'b']).query.includeSessionIds, ['a', 'b'])
  assert.equal(translateRequest({ query: 'x', archived: 'archived' }, []).empty, true)
  const degraded = translateRequest({ query: 'x', archived: 'active' }, undefined)
  assert.equal(degraded.code, 'archive-unavailable')
  assert.equal(degraded.query.excludeSessionIds, undefined)
})

test('translateRequest maps dates to createdAt and clamps limit', () => {
  const t = translateRequest({ query: 'x', from: '2026-01-02', to: '2026-01-03', limit: 500 }, [])
  assert.equal(t.query.limit, 100)
  assert.equal(t.query.createdAt.from, new Date('2026-01-02T00:00:00').getTime())
  assert.equal(t.query.createdAt.toExclusive, new Date('2026-01-04T00:00:00').getTime())
  assert.equal(translateRequest({ query: 'x', limit: 0 }, []).query.limit, 1)
  assert.equal(translateRequest({ query: '  ' }, []).error, '缺少 query')
})

test('searchContent streams frames into panel hits with highlights', async () => {
  const search = { stream: async function* () {
    yield { type: 'matches', items: [{ sessionId: 's1', title: 'T', createdAt: 100, match: { field: 'response', seq: 7, time: 200, snippet: 'say hello', highlights: [{ start: 4, end: 9 }] } }] }
    yield { type: 'done', hasMore: true, complete: false, progress: { state: 'indexing' } }
  } }
  const res = await searchContent({ query: 'hello' }, { sessionSearch: search, archivedIds: [] })
  assert.equal(res.ok, true)
  assert.equal(res.complete, false)
  assert.equal(res.hasMore, true)
  assert.equal(res.items[0].type, 'response')
  assert.equal(res.items[0].seq, 7)
  assert.equal(res.items[0].updatedAt, 100)
  assert.deepEqual(res.items[0].highlights, [{ start: 4, end: 9 }])
  assert.deepEqual(res.progress, { state: 'indexing' })
})

test('searchContent maps title hits with null seq to -1', async () => {
  const search = { search: async () => ({ items: [{ sessionId: 's2', title: 'Title hit', match: { field: 'title', seq: null, time: 5, snippet: 'Title' } }], complete: true }) }
  const res = await searchContent({ query: 'title' }, { sessionSearch: search })
  assert.equal(res.ok, true)
  assert.equal(res.complete, true)
  assert.equal(res.items[0].seq, -1)
})

test('searchContent surfaces the official error code and missing-service state', async () => {
  const failing = { search: async () => { const err = new Error('boom'); err.code = 'SESSION_SEARCH_TIMEOUT'; throw err } }
  const bad = await searchContent({ query: 'x' }, { sessionSearch: failing })
  assert.equal(bad.ok, false)
  assert.equal(bad.code, 'SESSION_SEARCH_TIMEOUT')
  const missing = await searchContent({ query: 'x' }, {})
  assert.equal(missing.ok, false)
  assert.equal(missing.code, 'search-unavailable')
})

test('enrichTurnGaps reads each session once and tolerates failure', async () => {
  let calls = 0
  const items = [
    { sessionId: 's1', seq: 2 },
    { sessionId: 's1', seq: 3 },
    { sessionId: 's2', seq: 9 },
    { sessionId: 's3', seq: -1 },
  ]
  await enrichTurnGaps(items, async (id) => {
    calls += 1
    if (id === 's2') throw new Error('boom')
    return [
      { seq: 2, turn: 0, turnGap: 55, type: 'user/message', text: 'a' },
      { seq: 3, turn: 1, turnGap: 54, type: 'assistant/message', text: 'b' },
    ]
  })
  assert.equal(calls, 2)
  assert.equal(items[0].turn, 0)
  assert.equal(items[0].turnGap, 55)
  assert.equal(items[1].turnGap, 54)
  assert.equal(items[2].turnGap, undefined)
  assert.equal(items[3].turnGap, undefined)
})
