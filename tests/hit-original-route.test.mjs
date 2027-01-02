#!/usr/bin/env node
import assert from 'node:assert/strict'
import test from 'node:test'
import { apply } from '../src/index.ts'

function fakeCtx(services) {
  let handler
  const ctx = {
    webServer: { register(route) { handler = route.handler; return () => {} } },
    webStartup: { trustedHosts: ['127.0.0.1:3080'] },
    effect(fn) { const off = fn(); return typeof off === 'function' ? off : () => {} },
    get(name) { return services[name] },
  }
  apply(ctx)
  return handler
}

async function invoke(handler, { method = 'POST', url = '/switch-search/api/hit-original', body = {}, headers = {} } = {}) {
  const payload = Buffer.from(JSON.stringify(body))
  const req = {
    method, url,
    headers: { host: '127.0.0.1:3080', 'content-type': 'application/json', ...headers },
    async *[Symbol.asyncIterator]() { yield payload },
  }
  const out = { status: 0, body: '' }
  const res = { writeHead(status) { out.status = status }, end(text) { out.body = String(text) } }
  await handler(req, res)
  return { status: out.status, json: JSON.parse(out.body || '{}') }
}

const sessionQuery = {
  async readEvent({ sessionId, seq }) {
    if (sessionId !== 's1' || seq !== 2) throw new Error('missing event')
    return { target: { seq: 2, type: 'user/message', data: { content: [{ type: 'text', text: 'the original line' }] } } }
  },
  async traceEvent({ sessionId, seq }) {
    if (sessionId !== 's1' || seq !== 2) throw new Error('missing event')
    return { target: { seq: 2, surface: 'shadowed' }, replacementChain: [7] }
  },
}

test('hit-original route returns original text and final replacement', async () => {
  const handler = fakeCtx({ sessionQuery })
  const out = await invoke(handler, { body: { sessionId: 's1', seq: 2 } })
  assert.equal(out.status, 200)
  assert.equal(out.json.ok, true)
  assert.deepEqual(out.json.item, {
    sessionId: 's1', seq: 2, type: 'user/message', text: 'the original line', onSurface: false, replacedBy: 7,
  })
})

test('hit-original route degrades: bad payload, read failure, missing service, bad method', async () => {
  const handler = fakeCtx({ sessionQuery })
  const bad = await invoke(handler, { body: {} })
  assert.equal(bad.json.ok, false)
  assert.equal(bad.json.code, 'invalid-input')
  const failed = await invoke(handler, { body: { sessionId: 's1', seq: 99 } })
  assert.equal(failed.json.ok, false)
  assert.equal(failed.json.code, 'read-failed')
  const noService = fakeCtx({})
  const absent = await invoke(noService, { body: { sessionId: 's1', seq: 2 } })
  assert.equal(absent.json.ok, false)
  assert.equal(absent.json.code, 'query-unavailable')
  const get = await invoke(handler, { method: 'GET' })
  assert.equal(get.status, 405)
})