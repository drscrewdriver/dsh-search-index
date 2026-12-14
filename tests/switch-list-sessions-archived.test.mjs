#!/usr/bin/env node
/**
 * `list-sessions` must carry the session's archive bit on **both** of its
 * mutually exclusive return paths (issue #6, root cause).
 *
 * Why this test exists
 * --------------------
 * The panel filters the title corpus locally by a three-state chip
 * (all / active / archived) reading `item.archived`. `list-sessions` had two
 * producers — the index fast path and the live `sessionQuery` fallback — and
 * neither emitted the field. The chip therefore saw `undefined` on every row
 * and「活跃」silently meant "everything" while「归档」was always empty.
 *
 * Contract pinned here:
 * - index branch row  → `archived: true` for an archived session, `false` else
 * - fallback branch row → same, sourced from `runtime.registry().archivedSessionIds`
 * - the value is a real boolean: `1 / 0` would break BOTH client chips
 *   (`item.archived !== true` and `=== true` both miss a number).
 *
 * The two branches are driven through the real route with a fake host, so the
 * test fails if the wiring (not just the mapper) regresses.
 *
 * Usage: node --import tsx tests/switch-list-sessions-archived.test.mjs
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Readable } from 'node:stream'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const searchIndex = await import('../src/index.ts')
const { SwitchIndexEngine } = await import('../src/host/index/engine.ts')

const cleanups = []
// Cleanup runs at exit, when the engine may still hold the sqlite file open:
// on Windows the unlink then answers EBUSY, and a throw inside an exit handler
// turns a green suite red. A temp dir we cannot delete is not a test failure —
// leave it to the OS instead of failing the process.
process.on('exit', () => {
  for (const dir of cleanups) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      // still locked by an open handle; the OS reclaims %TEMP%
    }
  }
})

function makeDir() {
  const dir = mkdtempSync(join(tmpdir(), 'idx-list-archived-'))
  cleanups.push(dir)
  return dir
}

/** 与线上 profile 同构的 sessionQuery 桩；只实现 list-sessions 用到的两个面。 */
function sessionQueryStub(records) {
  return {
    listSessions: async () => records,
    readSession: async () => { throw new Error('not needed') },
    readTitleSnapshots: async () => [],
  }
}

/**
 * 装一个最小 host。`registry` 缺席时沿用真实链路（registry 未挂载 → 回退
 * storage 文件/空集），这里显式注入，保证归档集合可控。
 */
function bootHost(entry, { sessionQuery, registry } = {}) {
  const routes = []
  const disposers = []
  const ctx = {
    webServer: { register(route) { routes.push(route); return () => {} } },
    webStartup: { trustedHosts: ['127.0.0.1:9999'] },
    get(name) {
      if (name === 'sessionQuery') return sessionQuery
      if (name === 'workspaceRegistry') return registry
      return undefined
    },
    effect(fn) {
      const disposer = fn()
      disposers.push(typeof disposer === 'function' ? disposer : () => {})
      return () => {}
    },
    logger: { info: () => {}, warn: () => {} },
  }
  searchIndex.apply(ctx, entry)
  return {
    route: routes[0],
    close() {
      for (const dispose of disposers) {
        try { dispose() } catch { /* 清理失败不影响断言 */ }
      }
    },
  }
}

/** POST 一条 fenced 方法。 */
function callRoute(route, method, body = {}) {
  return new Promise((resolve, reject) => {
    const req = Readable.from([Buffer.from(JSON.stringify(body))])
    req.method = 'POST'
    req.url = `/switch-search/api/${method}`
    req.headers = { host: '127.0.0.1:9999', 'content-type': 'application/json' }
    const res = {
      statusCode: 0,
      writeHead(code) { this.statusCode = code },
      end(text) { resolve({ status: this.statusCode, body: JSON.parse(text) }) },
    }
    Promise.resolve(route.handler(req, res)).catch(reject)
  })
}

/** 索引在 apply 里异步 open：等到某条断言条件成立（默认 5s 上限）。 */
async function waitFor(probe, label) {
  const deadline = Date.now() + 5_000
  for (;;) {
    const value = await probe()
    if (value !== undefined) return value
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${label}`)
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
}

// apply() 会挂一个后台轮询 interval；断言跑完后显式收尾，避免 harness 挂住
// 进程（unref 的短定时器：没有别的句柄时进程照常正常退出）。
test.after(() => {
  setTimeout(() => process.exit(process.exitCode ?? 0), 150).unref()
})

test('fallback branch: items carry a real boolean `archived` from the archive set', async () => {
  const dir = makeDir()
  const host = bootHost(
    { enabled: true, autoSync: false, syncIntervalMs: 0, indexDir: dir },
    {
      sessionQuery: sessionQueryStub([
        { header: { id: 'live-active', version: 1, createdAt: 1_000, cwd: '/w' } },
        { header: { id: 'live-archived', version: 1, createdAt: 2_000, cwd: '/w' } },
      ]),
      registry: { archivedSessionIds: ['live-archived'] },
    },
  )
  try {
    const { body } = await callRoute(host.route, 'list-sessions')
    assert.equal(body.ok, true, `list-sessions must succeed: ${JSON.stringify(body)}`)
    assert.equal(body.items.length, 2, 'fallback branch must serve the live records')
    const byId = new Map(body.items.map((item) => [item.sessionId, item]))
    assert.equal(byId.get('live-active').archived, false, 'non-archived live row must be archived=false')
    assert.equal(byId.get('live-archived').archived, true, 'archived live row must be archived=true')
    for (const item of body.items) {
      assert.equal(typeof item.archived, 'boolean', `${item.sessionId}: archived must be a boolean, not ${typeof item.archived}`)
    }
  } finally {
    host.close()
  }
})

test('index branch: items carry a real boolean `archived` from the indexed row', async () => {
  const dir = makeDir()
  const seeded = new SwitchIndexEngine({ path: join(dir, 'index.sqlite') })
  await seeded.open()
  seeded.upsertSession({
    sessionId: 'idx-active', version: 1, updatedAt: 1_000, title: '活跃会话', cwd: '/w',
    events: [{ seq: 0, type: 'user/message', time: 1_000, surfaceOp: 'append', data: { content: [{ type: 'text', text: '山竹' }] } }],
  })
  seeded.upsertSession({
    sessionId: 'idx-archived', version: 1, updatedAt: 2_000, title: '归档会话', cwd: '/w',
    events: [{ seq: 0, type: 'user/message', time: 2_000, surfaceOp: 'append', data: { content: [{ type: 'text', text: '榴莲' }] } }],
  })
  seeded.setArchivedOne('idx-archived', true)
  assert.equal(seeded.listIndexedSessions().find((s) => s.sessionId === 'idx-archived').archived, true, 'seed sanity')
  seeded.close()

  const host = bootHost({ enabled: true, autoSync: false, syncIntervalMs: 0, indexDir: dir }, { sessionQuery: undefined })
  try {
    // 索引 open 是异步的：等到种子行真的由索引分支服务。
    const items = await waitFor(async () => {
      const { body } = await callRoute(host.route, 'list-sessions')
      return body.items?.length === 2 ? body.items : undefined
    }, 'index branch to serve the seeded corpus')
    const byId = new Map(items.map((item) => [item.sessionId, item]))
    assert.equal(byId.get('idx-active').archived, false, 'non-archived indexed row must be archived=false')
    assert.equal(byId.get('idx-archived').archived, true, 'archived indexed row must be archived=true')
    for (const item of items) {
      assert.equal(typeof item.archived, 'boolean', `${item.sessionId}: archived must be a boolean, not ${typeof item.archived}`)
    }
  } finally {
    host.close()
  }
})
