#!/usr/bin/env node
/**
 * issue #7 —— 同步触发合并（F1）。
 *
 * 契约：`request()` 不是「再来一次 poll」的同义词。`minPassGapMs` 窗口内的
 * 多次请求必须合并成**最多一轮**，否则 `list-sessions` RPC 会把同步成本挂到
 * UI 刷新频率上（面板连点 10 次 = 10 轮全量列举，这是报告里「持续空转」的
 * 直接来源之一）。正在跑的时候来的请求也只记一个「跑完补一轮」，不叠加。
 *
 * Usage: node --import tsx tests/sync-trigger.test.mjs
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { SwitchIndexEngine } from '../src/host/index/engine.ts'
import { SwitchWatermarkSync } from '../src/host/index/sync.ts'

const cleanups = []
process.on('exit', () => { for (const dir of cleanups) rmSync(dir, { recursive: true, force: true }) })

/** 最小可索引事件。 */
function userMessage(seq, text) {
  return { seq, type: 'user/message', time: 1000 + seq, surfaceOp: 'append', data: { content: [{ type: 'text', text }] } }
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

/**
 * 假语料：N 个会话 + 记账的 listSessions / readSession。
 * @param {number} count - 会话数。
 */
function fakeCorpus(count) {
  const records = Array.from({ length: count }, (_, i) => ({
    header: { id: `s${i}`, version: 1, createdAt: 1_000 + i, cwd: '/w' },
  }))
  const stats = { listCalls: 0, reads: [], passes: 0 }
  const query = {
    listSessions: async () => {
      stats.listCalls += 1
      stats.passes += 1
      return records
    },
    readSession: async (sessionId) => {
      stats.reads.push(sessionId)
      const record = records.find(r => r.header.id === sessionId)
      return { session: record.header, events: [userMessage(0, `正文 ${sessionId}`)] }
    },
  }
  return { records, stats, query }
}

/**
 * @param {number} gapMs - 合并窗口。
 * @param {number} budget - 单轮预算（本文件不关心，给够）。
 */
function makeSync(engine, query, gapMs, budget = 64) {
  return new SwitchWatermarkSync(
    engine,
    query,
    () => ({ archivedSessionIds: [] }),
    undefined,
    undefined,
    undefined,
    undefined,
    () => ({ minPassGapMs: gapMs, maxReadsPerPass: budget }),
  )
}

function makeEngine() {
  const dir = mkdtempSync(join(tmpdir(), 'sync-trigger-'))
  cleanups.push(dir)
  return new SwitchIndexEngine({ path: join(dir, 'index.sqlite') })
}

test('request: 窗口内的连点合并成一轮，不随点击次数线性放大', async () => {
  const engine = makeEngine()
  await engine.open()
  const { stats, query } = fakeCorpus(5)
  const sync = makeSync(engine, query, 300)

  // 面板连点 5 次（同步触发，模拟 list-sessions 被连续打）。
  for (let i = 0; i < 5; i += 1) sync.request('ui')

  await sleep(120)
  assert.equal(stats.listCalls, 1, '5 次 request 只应起 1 轮全量列举')
  assert.equal(sync.snapshot().lastReadCount, 5, '这一轮把 5 个会话读完')

  // 窗口末尾只补一轮（跑着的时候来的请求合并进 queued），不是再补四轮。
  await sleep(600)
  assert.equal(stats.listCalls, 2, `窗口后最多再补 1 轮，实际 ${stats.listCalls}`)
  assert.equal(sync.snapshot().passesLastMinute, 2)
  sync.dispose()
  engine.close()
})

test('request: 没有任何触发时空转归零', async () => {
  const engine = makeEngine()
  await engine.open()
  const { stats, query } = fakeCorpus(3)
  const sync = makeSync(engine, query, 50)

  await sleep(200)
  assert.equal(stats.listCalls, 0, '没 request 就不该自己起轮')
  assert.equal(sync.snapshot().passesLastMinute, 0)
  assert.equal(sync.hasPendingWork(), false)
  sync.dispose()
  engine.close()
})

test('request: 空闲时立即触发（距上轮已过窗口）', async () => {
  const engine = makeEngine()
  await engine.open()
  const { stats, query } = fakeCorpus(2)
  const sync = makeSync(engine, query, 30)

  sync.request('ui')
  await sleep(60)
  assert.equal(stats.listCalls, 1, '首轮必须立即起（首建不能等窗口）')
  // 距上轮已远超窗口 → 下一 request 立即起，不排队。
  await sleep(60)
  sync.request('dirty')
  await sleep(40)
  assert.equal(stats.listCalls, 2)
  sync.dispose()
  engine.close()
})
