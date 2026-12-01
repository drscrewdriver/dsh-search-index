#!/usr/bin/env node
/**
 * issue #7 —— 脏标记驱动（F2）。
 *
 * 契约：定时器到点不等于「必须跑一轮」。没有 `session/event` 写入、也没有预算
 * 欠账时，只有在 `fullScanEveryMs` 兜底窗口到点后才跑；`syncDirtyOnly:false`
 * 是显式回退开关，行为退回 0.8.6（每周期必跑）。
 *
 * 决策函数是纯函数，正是为了这条契约能被钉住——它埋在 setInterval 里时回归
 * 没有任何信号，只能靠用户观察 CPU。
 *
 * Usage: node --import tsx tests/sync-dirty.test.mjs
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { SwitchIndexEngine } from '../src/host/index/engine.ts'
import { shouldSyncNow, SwitchWatermarkSync } from '../src/host/index/sync.ts'

const cleanups = []
process.on('exit', () => { for (const dir of cleanups) rmSync(dir, { recursive: true, force: true }) })

function userMessage(seq, text) {
  return { seq, type: 'user/message', time: 1000 + seq, surfaceOp: 'append', data: { content: [{ type: 'text', text }] } }
}

/** 基线输入：刚跑过一轮、没有脏标记。 */
function baseInput(overrides = {}) {
  return {
    autoSync: true,
    syncDirtyOnly: true,
    fullScanEveryMs: 300_000,
    lastSyncAt: 10_000,
    pendingWork: false,
    now: 10_000 + 30_000,
    ...overrides,
  }
}

test('shouldSyncNow: 无脏标记且兜底窗口未到 → 不跑（稳态空转归零）', () => {
  assert.equal(shouldSyncNow(baseInput()), false)
})

test('shouldSyncNow: 有脏标记 → 跑', () => {
  assert.equal(shouldSyncNow(baseInput({ pendingWork: true })), true)
})

test('shouldSyncNow: 兜底窗口到点 → 无条件跑一次（防离线外部写入漏检）', () => {
  assert.equal(shouldSyncNow(baseInput({ now: 10_000 + 300_000 })), true)
  assert.equal(shouldSyncNow(baseInput({ now: 10_000 + 299_999 })), false, '窗口内一秒都不该跑')
})

test('shouldSyncNow: syncDirtyOnly=false 退回旧行为（每周期必跑）', () => {
  assert.equal(shouldSyncNow(baseInput({ syncDirtyOnly: false })), true, '回归开关必须真的恢复旧路径')
  assert.equal(shouldSyncNow(baseInput({ syncDirtyOnly: false, autoSync: false })), false, 'autoSync=false 永远不跑')
})

test('hasPendingWork: 事件写入点亮脏标记，跑完一轮后熄灭', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sync-dirty-'))
  cleanups.push(dir)
  const engine = new SwitchIndexEngine({ path: join(dir, 'index.sqlite') })
  await engine.open()
  const records = [{ header: { id: 'd1', version: 1, createdAt: 1, cwd: '/w' } }]
  const query = {
    listSessions: async () => records,
    readSession: async (id) => ({ session: records[0].header, events: [userMessage(0, `正文 ${id}`)] }),
  }
  const sync = new SwitchWatermarkSync(engine, query, () => ({ archivedSessionIds: [] }))

  assert.equal(sync.hasPendingWork(), false, '刚启动没有待办')
  sync.markDirty()
  assert.equal(sync.hasPendingWork(), true, 'event 写入后必须有待办')

  const snapshot = await sync.poll()
  assert.equal(sync.hasPendingWork(), false, '跑完一轮脏标记必须熄灭')
  assert.equal(snapshot.lastReadCount, 1)
  assert.equal(snapshot.passesLastMinute, 1, '该轮计入 60s 窗口')
  assert.equal(snapshot.pending, 0)

  sync.dispose()
  assert.equal(sync.hasPendingWork(), false, 'dispose 后不留欠账')
  engine.close()
})
