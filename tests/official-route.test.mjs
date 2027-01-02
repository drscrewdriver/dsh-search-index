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

async function invoke(handler, { method = 'POST', url = '/switch-search/api/list-sessions', body = {}, headers = {} } = {}) {
  const payload = Buffer.from(JSON.stringify(body))
  const req = {
    method,
    url,
    headers: { host: '127.0.0.1:3080', 'content-type': 'application/json', ...headers },
    async *[Symbol.asyncIterator]() { yield payload },
  }
  const out = { status: 0, body: '' }
  const res = {
    writeHead(status) { out.status = status },
    end(text) { out.body = String(text) },
  }
  await handler(req, res)
  return { status: out.status, json: JSON.parse(out.body || '{}') }
}

const sessionQuery = {
  async listSessions() {
    return [
      { header: { id: 's1', title: undefined, createdAt: 10, cwd: '/w' } },
      { header: { id: 's2', createdAt: 20, cwd: '/w' } },
    ]
  },
  async readTitleSnapshots(ids) {
    return ids.map(id => id === 's1' ? { status: 'fulfilled', value: { session: { id }, title: { title: 'First' } } } : { status: 'rejected' })
  },
  async readSurface(sessionId) {
    if (sessionId !== 's1') throw new Error('no such session')
    return { events: [
      { seq: 1, type: 'turn/start', data: {} },
      { seq: 2, type: 'user/message', data: { content: [{ type: 'text', text: 'hello from user message' }] } },
      { seq: 3, type: 'turn/start', data: {} },
      { seq: 4, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'latest' }] } } },
    ] }
  },
}

const sessionSearch = {
  async *stream() {
    yield { type: 'matches', items: [{ sessionId: 's1', title: 'First', createdAt: 10, match: { field: 'prompt', seq: 2, time: 11, snippet: 'hello from user', highlights: [{ start: 0, end: 5 }] } }] }
    yield { type: 'done', hasMore: false, complete: true }
  },
}

test('route fences untrusted hosts and non-POST methods', async () => {
  const handler = fakeCtx({ sessionQuery, sessionSearch, workspaceRegistry: { archivedSessionIds: ['s2'] } })
  const forbidden = await invoke(handler, { headers: { host: 'evil.example' } })
  assert.equal(forbidden.status, 403)
  const wrongMethod = await invoke(handler, { method: 'GET' })
  assert.equal(wrongMethod.status, 405)
})

test('list-sessions merges titles and the official archive set', async () => {
  const handler = fakeCtx({ sessionQuery, sessionSearch, workspaceRegistry: { archivedSessionIds: ['s2'] } })
  const out = await invoke(handler, { url: '/switch-search/api/list-sessions', body: {} })
  assert.equal(out.status, 200)
  assert.equal(out.json.ok, true)
  assert.deepEqual(out.json.items.map(i => [i.sessionId, i.title, i.archived]), [['s1', 'First', false], ['s2', '', true]])
})

test('content-search returns official hits without reading any session surface', async () => {
  let surfaceReads = 0
  const query = {
    ...sessionQuery,
    async readSurface(sessionId) {
      surfaceReads += 1
      return sessionQuery.readSurface(sessionId)
    },
  }
  const handler = fakeCtx({ sessionQuery: query, sessionSearch, workspaceRegistry: { archivedSessionIds: [] } })
  const out = await invoke(handler, { url: '/switch-search/api/content-search', body: { query: 'hello', types: ['user'] } })
  assert.equal(out.status, 200)
  assert.equal(out.json.ok, true)
  assert.equal(out.json.complete, true)
  assert.equal(out.json.items[0].seq, 2)
  assert.equal(out.json.items[0].field, 'prompt')
  assert.equal(out.json.items[0].turn, undefined)
  assert.equal(out.json.items[0].turnGap, undefined)
  assert.equal(surfaceReads, 0, 'content-search must not read full session surfaces for turn hints')
  assert.deepEqual(out.json.items[0].highlights, [{ start: 0, end: 5 }])
})

test('list-sessions reuses cached titles until a session changes', async () => {
  const records = [
    { header: { id: 's1', createdAt: 10, updatedAt: 10, cwd: '/w' } },
  ]
  let titleReads = 0
  const query = {
    async listSessions() { return records },
    async readTitleSnapshots(ids) {
      titleReads += 1
      return ids.map(id => ({ status: 'fulfilled', value: { session: { id }, title: { title: 'Cached' } } }))
    },
  }
  const handler = fakeCtx({ sessionQuery: query, sessionSearch, workspaceRegistry: { archivedSessionIds: [] } })
  const first = await invoke(handler, { url: '/switch-search/api/list-sessions', body: {} })
  assert.equal(first.json.items[0].title, 'Cached')
  const second = await invoke(handler, { url: '/switch-search/api/list-sessions', body: {} })
  assert.equal(second.json.items[0].title, 'Cached')
  assert.equal(titleReads, 1)
  records[0].header.updatedAt = 20
  await invoke(handler, { url: '/switch-search/api/list-sessions', body: {} })
  assert.equal(titleReads, 2, 'an updated session refreshes its title')
})
test('prewarm-hits maps surface turns, marks replaced seqs frozen, and caches per session', async () => {
  let reads = 0
  const query = {
    ...sessionQuery,
    async readSurface(sessionId) {
      reads += 1
      return sessionQuery.readSurface(sessionId)
    },
  }
  const handler = fakeCtx({ sessionQuery: query, sessionSearch, workspaceRegistry: { archivedSessionIds: [] } })
  const first = await invoke(handler, { url: '/switch-search/api/prewarm-hits', body: { hits: [
    { sessionId: 's1', seq: 2 },
    { sessionId: 's1', seq: 4 },
    { sessionId: 's1', seq: 99 },
    { sessionId: 's2', seq: 1 },
  ] } })
  assert.equal(first.json.ok, true)
  assert.deepEqual(first.json.items[0], { sessionId: 's1', seq: 2, onSurface: true, turn: 0, turnGap: 1 })
  assert.equal(first.json.items[1].turnGap, 0)
  assert.equal(first.json.items[1].onSurface, true)
  assert.equal(first.json.items[2].onSurface, false)
  assert.deepEqual(first.json.items[3], { sessionId: 's2', seq: 1 })
  assert.equal(reads, 2)
  const second = await invoke(handler, { url: '/switch-search/api/prewarm-hits', body: { hits: [{ sessionId: 's1', seq: 2 }] } })
  assert.equal(second.json.items[0].turnGap, 1)
  assert.equal(reads, 2, 'warm index must be reused within its TTL')
  const bad = await invoke(handler, { url: '/switch-search/api/prewarm-hits', body: {} })
  assert.equal(bad.json.ok, false)
})
test('content-search reports archive-unavailable when the registry is absent', async () => {
  const handler = fakeCtx({ sessionQuery, sessionSearch })
  const out = await invoke(handler, { url: '/switch-search/api/content-search', body: { query: 'hello', archived: 'active' } })
  assert.equal(out.json.ok, true)
  assert.equal(out.json.code, 'archive-unavailable')
})

test('locate-rows returns surface rows and degrades on read failure', async () => {
  const handler = fakeCtx({ sessionQuery, sessionSearch })
  const ok = await invoke(handler, { url: '/switch-search/api/locate-rows', body: { sessionId: 's1' } })
  assert.equal(ok.json.ok, true)
  assert.deepEqual(ok.json.rows.map(r => r.seq), [2, 4])
  const bad = await invoke(handler, { url: '/switch-search/api/locate-rows', body: { sessionId: 'nope' } })
  assert.equal(bad.json.ok, true)
  assert.deepEqual(bad.json.rows, [])
  const missing = await invoke(handler, { url: '/switch-search/api/locate-rows', body: {} })
  assert.equal(missing.json.ok, false)
})

test('unknown methods return 404 and missing search service degrades', async () => {
  const handler = fakeCtx({ sessionQuery })
  const unknown = await invoke(handler, { url: '/switch-search/api/doctor', body: {} })
  assert.equal(unknown.status, 404)
  const noSearch = await invoke(handler, { url: '/switch-search/api/content-search', body: { query: 'x' } })
  assert.equal(noSearch.json.ok, false)
  assert.equal(noSearch.json.code, 'search-unavailable')
})