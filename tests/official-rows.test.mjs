#!/usr/bin/env node
import assert from 'node:assert/strict'
import test from 'node:test'
import { buildLocateRows } from '../src/host/official/rows.ts'

const ev = (seq, type, data) => ({ seq, type, data })

test('builds rows with text, turn index and turn gap', () => {
  const events = [
    ev(1, 'turn/start', {}),
    ev(2, 'user/message', { content: [{ type: 'text', text: 'hello world' }] }),
    ev(3, 'assistant/message', { message: { content: [{ type: 'text', text: 'hi there' }] } }),
    ev(4, 'turn/start', {}),
    ev(5, 'tool/call', { name: 'bash', arguments: '{"cmd":"ls"}' }),
    ev(6, 'tool/result', { message: { content: [{ type: 'text', text: 'file.txt' }] } }),
    ev(7, 'turn/start', {}),
    ev(8, 'assistant/message', { message: { content: [{ type: 'text', text: 'latest reply' }] } }),
  ]
  const rows = buildLocateRows(events)
  assert.deepEqual(rows.map(r => [r.seq, r.turn, r.turnGap]), [[2, 0, 2], [3, 0, 2], [5, 1, 1], [6, 1, 1], [8, 2, 0]])
  assert.equal(rows[0].text, 'hello world')
  assert.ok(rows[2].text.includes('bash'))
  assert.ok(rows[3].text.includes('file.txt'))
  assert.equal(rows[4].text, 'latest reply')
})

test('structural and empty events produce no rows', () => {
  const rows = buildLocateRows([
    ev(1, 'turn/start', {}),
    ev(2, 'request/header', {}),
    ev(3, 'user/message', { content: '   ' }),
    ev(4, 'step/start', {}),
  ])
  assert.deepEqual(rows, [])
})

test('missing or empty events degrade to empty rows', () => {
  assert.deepEqual(buildLocateRows(undefined), [])
  assert.deepEqual(buildLocateRows([]), [])
})
