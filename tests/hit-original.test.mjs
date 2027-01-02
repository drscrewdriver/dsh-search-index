#!/usr/bin/env node
import assert from 'node:assert/strict'
import test from 'node:test'
import { parseHitRef, resolveHitOriginal } from '../src/host/official/original.ts'

const userEvent = (seq, text) => ({ seq, type: 'user/message', data: { content: [{ type: 'text', text }] } })

const queryFor = ({ win, trace, fail } = {}) => ({
  async readEvent() {
    if (fail === 'read') throw new Error('read boom')
    return win
  },
  async traceEvent() {
    if (fail === 'trace') throw new Error('trace boom')
    return trace
  },
})

test('parseHitRef validates payload', () => {
  assert.deepEqual(parseHitRef({ sessionId: 's1', seq: 3 }), { sessionId: 's1', seq: 3 })
  assert.equal(parseHitRef(null), undefined)
  assert.equal(parseHitRef({ sessionId: '', seq: 3 }), undefined)
  assert.equal(parseHitRef({ sessionId: 's1', seq: '3' }), undefined)
  assert.equal(parseHitRef({ sessionId: 's1', seq: Number.NaN }), undefined)
})

test('shadowed hit returns original text and final replacement seq', async () => {
  const query = queryFor({
    win: { target: userEvent(2, 'original compacted text') },
    trace: { target: { seq: 2, surface: 'shadowed' }, replacedBy: 5, replacementChain: [5, 9] },
  })
  const res = await resolveHitOriginal({ sessionId: 's1', seq: 2 }, { sessionQuery: query })
  assert.equal(res.ok, true)
  assert.deepEqual(res.item, {
    sessionId: 's1', seq: 2, type: 'user/message', text: 'original compacted text', onSurface: false, replacedBy: 9,
  })
})

test('current event is marked onSurface and has no replacedBy', async () => {
  const query = queryFor({
    win: { target: userEvent(4, 'still here') },
    trace: { target: { seq: 4, surface: 'current' }, replacementChain: [] },
  })
  const res = await resolveHitOriginal({ sessionId: 's1', seq: 4 }, { sessionQuery: query })
  assert.equal(res.ok, true)
  assert.equal(res.item.onSurface, true)
  assert.equal('replacedBy' in res.item, false)
})

test('empty chain falls back to direct replacedBy; self pointer is dropped', async () => {
  const query = queryFor({
    win: { target: userEvent(2, 'x') },
    trace: { target: { seq: 2, surface: 'shadowed' }, replacedBy: 7, replacementChain: [] },
  })
  const direct = await resolveHitOriginal({ sessionId: 's1', seq: 2 }, { sessionQuery: query })
  assert.equal(direct.item.replacedBy, 7)
  const self = queryFor({
    win: { target: userEvent(2, 'x') },
    trace: { target: { seq: 2, surface: 'shadowed' }, replacedBy: 2, replacementChain: [2] },
  })
  const own = await resolveHitOriginal({ sessionId: 's1', seq: 2 }, { sessionQuery: self })
  assert.equal('replacedBy' in own.item, false)
})

test('structural event yields empty text but still ok', async () => {
  const query = queryFor({
    win: { target: { seq: 1, type: 'turn/start', data: {} } },
    trace: { target: { seq: 1, surface: 'log-only' } },
  })
  const res = await resolveHitOriginal({ sessionId: 's1', seq: 1 }, { sessionQuery: query })
  assert.equal(res.ok, true)
  assert.equal(res.item.text, '')
  assert.equal(res.item.onSurface, false)
})

test('missing service, invalid payload, missing event and read failures degrade', async () => {
  const noService = await resolveHitOriginal({ sessionId: 's1', seq: 2 }, {})
  assert.equal(noService.ok, false)
  assert.equal(noService.code, 'query-unavailable')
  const partial = await resolveHitOriginal({ sessionId: 's1', seq: 2 }, { sessionQuery: { readEvent: async () => ({}) } })
  assert.equal(partial.code, 'query-unavailable')
  const invalid = await resolveHitOriginal({}, { sessionQuery: queryFor({}) })
  assert.equal(invalid.code, 'invalid-input')
  const missing = await resolveHitOriginal({ sessionId: 's1', seq: 2 }, { sessionQuery: queryFor({ trace: {} }) })
  assert.equal(missing.ok, false)
  assert.equal(missing.code, 'event-missing')
  const boom = await resolveHitOriginal({ sessionId: 's1', seq: 2 }, { sessionQuery: queryFor({ fail: 'read' }) })
  assert.equal(boom.ok, false)
  assert.equal(boom.code, 'read-failed')
  assert.ok(boom.error.includes('read boom'))
})