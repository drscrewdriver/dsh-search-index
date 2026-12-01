#!/usr/bin/env node
/**
 * issue #7 —— 单轮重读预算（F3）。
 *
 * 契约：宿主侧每次 `readSession()` 内部都要重新列举整个语料（`corpus.load()
 * → listPersisted()`），所以「一轮读 K 个」的真实代价是 O(K×N)。预算把单轮
 * 真·IO 钉在 `maxReadsPerPass`，欠账进 retryQueue 下一轮优先处理：
 *   - 单轮重读数 ≤ 预算，剩余进 pending；
 *   - 没有会话被读两次（预算只摊平，不重复、不丢弃）；
 *   - 连续跑下去最终 pending 归零（最终一致）。
 *
 * Usage: node --import tsx tests/sync-budget.test.mjs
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

function userMessage(seq, text) {
  return { seq, type: 'user/message', time: 1000 + seq, surfaceOp: 'append', data: { content: [{ type: 'text', text }] } }
}

test('budget: 200 个待更新会话按 64/轮摊平，不重读不丢会话', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sync-budget-'))
  cleanups.push(dir)
  const engine = new SwitchIndexEngine({ path: join(dir, 'index.sqlite') })
  await engine.open()

  const TOTAL = 200
  const BUDGET = 64
  const records = Array.from({ length: TOTAL }, (_, i) => ({
    header: { id: `b${String(i).padStart(3, '0')}`, version: 1, createdAt: 1_000 + i, cwd: '/w' },
  }))
  const reads = []
  const query = {
    listSessions: async () => records,
    readSession: async (sessionId) => {
      reads.push(sessionId)
      const record = records.find(r => r.header.id === sessionId)
      return { session: record.header, events: [userMessage(0, `正文 ${sessionId}`)] }
    },
  }
  // 合并窗口拉到 60s：本测试手动 poll，不接受定时器插入的轮次。
  const sync = new SwitchWatermarkSync(
    engine, query, () => ({ archivedSessionIds: [] }), undefined, undefined, undefined, undefined,
    () => ({ minPassGapMs: 60_000, maxReadsPerPass: BUDGET }),
  )

  const first = await sync.poll()
  assert.equal(first.lastReadCount, BUDGET, `首轮只读预算内的 ${BUDGET} 个`)
  assert.equal(first.pending, TOTAL - BUDGET, '其余全部登记为欠账')
  assert.equal(reads.length, BUDGET)
  assert.equal(first.total, TOTAL, '语料总数照常统计（预算只限制重读）')

  let pass = 1
  let snapshot = first
  while (snapshot.pending > 0) {
    const before = snapshot.pending
    snapshot = await sync.poll()
    pass += 1
    assert.ok(pass <= 10, '欠账必须在有限轮内清空')
    assert.ok(snapshot.lastReadCount <= BUDGET, `第 ${pass} 轮重读数不得超预算`)
    assert.ok(snapshot.pending < before, '每轮必须推进（pending 单调下降）')
  }

  assert.equal(snapshot.pending, 0, '最终 pending 归零')
  assert.equal(reads.length, TOTAL, `200 个会话各读一次，实际 ${reads.length}`)
  assert.equal(new Set(reads).size, TOTAL, '没有会话被读两次')
  assert.equal(engine.countSessions(), TOTAL, '全部会话都已入索引')

  sync.dispose()
  engine.close()
})
