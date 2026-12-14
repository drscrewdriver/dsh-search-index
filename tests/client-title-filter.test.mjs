#!/usr/bin/env node
/**
 * 标题模式本地筛选的组合矩阵（issue #6）。
 *
 * 为什么要有这个测试
 * ------------------
 * 标题行的筛选原来写在面板组件的 `useMemo` 里，关键词非空时从**域名结果**
 * 重新起算（`byDomain.filter`），把已经算好的日期区间整段丢掉 —— 用户填了
 * 起止日期，结果里仍有区间外的会话。渲染路径本套件跑不到，所以筛选逻辑被
 * 抽成 `src/client/title-filter.ts` 的纯函数，这里按
 * 「归档三态 × 关键词空/非空 × 日期设/不设」逐格钉死。
 *
 * 兼容语义：旧宿主半可能不给 `archived`，缺省行按「活跃」对待（checklist 项），
 * 不是「归档」也不是第三种态。
 *
 * Usage: node --import tsx tests/client-title-filter.test.mjs
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { filterTitleRows } from '../src/client/title-filter.ts'

/** UUID 样例：完整形态、`session-` 前缀查询、裸短名、大写字面都以它为准。 */
const UUID_A = '5f6cc95d-1234-4abc-9def-0123456789ab'
/** 同族 UUID（前 8 位相同），用来验证命中仍受归档域/日期区间约束。 */
const UUID_ARCHIVED = '9a1b2c3d-0000-4abc-8def-0123456789ab'
const UUID_OUTSIDE = '9a1b2c3d-0000-4abc-8def-ffffffffffff'

/** 语料：updatedAt 分层 + 归档三态（false / true / 缺省）。 */
const ROWS = [
  { sessionId: 'active-in', title: 'Alpha 活跃', cwd: '/work/alpha', updatedAt: 2000, archived: false },
  { sessionId: 'archived-in', title: 'Beta 归档', cwd: '/work/beta', updatedAt: 2000, archived: true },
  { sessionId: 'legacy-in', title: 'Gamma 旧行', cwd: '/work/gamma', updatedAt: 2000 },
  { sessionId: 'active-old', title: 'Alpha 早', cwd: '/work/old', updatedAt: 1000, archived: false },
  { sessionId: 'active-future', title: 'Alpha 晚', cwd: '/work/future', updatedAt: 5000, archived: false },
  // UUID 行：title / cwd 都不含 UUID 片段，命中只可能来自 sessionId 分支。
  { sessionId: UUID_A, title: '无关标题', cwd: '/work/uuid', updatedAt: 2000, archived: false },
]

const ids = (rows) => rows.map((row) => row.sessionId)
const NARROW = { from: 2000, to: 3000 }

test('归档三态 × 空关键词：筛选力的唯一来源是 archived 位', () => {
  const cases = [
    { archivedFilter: 'all', want: ROWS.map((row) => row.sessionId) },
    // 缺省（旧数据形状）按活跃：legacy-in 必须留下。
    { archivedFilter: 'active', want: ['active-in', 'legacy-in', 'active-old', 'active-future', UUID_A] },
    { archivedFilter: 'archived', want: ['archived-in'] },
  ]
  for (const { archivedFilter, want } of cases) {
    const got = ids(filterTitleRows(ROWS, { normalized: '', archivedFilter, dateRange: {} }))
    assert.deepEqual(got, want, `archivedFilter=${archivedFilter}`)
  }
})

test('归档三态 × 非空关键词：域过滤不会被关键词分支甩掉', () => {
  const cases = [
    { archivedFilter: 'all', want: ['active-in', 'active-old', 'active-future'] },
    { archivedFilter: 'active', want: ['active-in', 'active-old', 'active-future'] },
    { archivedFilter: 'archived', want: [] },
  ]
  for (const { archivedFilter, want } of cases) {
    const got = ids(filterTitleRows(ROWS, { normalized: 'alpha', archivedFilter, dateRange: {} }))
    assert.deepEqual(got, want, `archivedFilter=${archivedFilter} + 关键词`)
  }
  assert.deepEqual(
    ids(filterTitleRows(ROWS, { normalized: 'beta', archivedFilter: 'archived', dateRange: {} })),
    ['archived-in'],
    '归档域 + 命中归档行关键词必须返回该行',
  )
})

test('issue #6 主症状：关键词非空 + 窄日期区间，区间外会话必须被排除', () => {
  const got = ids(filterTitleRows(ROWS, { normalized: 'alpha', archivedFilter: 'all', dateRange: NARROW }))
  // 修复前这里返回 active-in + active-old + active-future（日期被绕过）。
  assert.deepEqual(got, ['active-in'], '日期区间必须在关键词非空时仍然生效')
  assert.ok(!got.includes('active-old'), '早于 from 的会话必须排除')
  assert.ok(!got.includes('active-future'), '不早于 to 的会话必须排除')
})

test('日期区间左右边界：左闭右开', () => {
  const rows = [
    { sessionId: 'at-from', title: 't', cwd: '/', updatedAt: 2000 },
    { sessionId: 'before-from', title: 't', cwd: '/', updatedAt: 1999 },
    { sessionId: 'at-to', title: 't', cwd: '/', updatedAt: 3000 },
    { sessionId: 'after-to', title: 't', cwd: '/', updatedAt: 3001 },
  ]
  assert.deepEqual(
    ids(filterTitleRows(rows, { normalized: '', archivedFilter: 'all', dateRange: NARROW })),
    ['at-from'],
    'from 含、to 不含（结束日次日 00:00 的边界约定）',
  )
})

test('只设单边日期 / 完全不设日期都成立', () => {
  assert.deepEqual(
    ids(filterTitleRows(ROWS, { normalized: '', archivedFilter: 'all', dateRange: { from: 2000 } })),
    ['active-in', 'archived-in', 'legacy-in', 'active-future', UUID_A],
  )
  assert.deepEqual(
    ids(filterTitleRows(ROWS, { normalized: '', archivedFilter: 'all', dateRange: { to: 2000 } })),
    ['active-old'],
  )
  assert.deepEqual(
    ids(filterTitleRows(ROWS, { normalized: '', archivedFilter: 'all', dateRange: {} })),
    ROWS.map((row) => row.sessionId),
  )
})

test('关键词走 cwd 也能命中，且大小写不敏感（normalized 为小写）', () => {
  assert.deepEqual(
    ids(filterTitleRows(ROWS, { normalized: 'work/old', archivedFilter: 'all', dateRange: {} })),
    ['active-old'],
  )
})

/** UUID 专用语料：域内 / 归档 / 日期区间外各一行，都用同族前缀。 */
const UUID_ROWS = [
  ...ROWS,
  { sessionId: UUID_ARCHIVED, title: '归档的同族会话', cwd: '/work/uuid2', updatedAt: 2500, archived: true },
  { sessionId: UUID_OUTSIDE, title: '区间外的同族会话', cwd: '/work/uuid3', updatedAt: 9000, archived: false },
]

test('关键词命中 sessionId：完整 UUID / session- 前缀 / 裸短名 / 大小写任意', () => {
  const cases = [
    { query: UUID_A, want: [UUID_A], label: '完整 UUID' },
    { query: `session-${UUID_A}`, want: [UUID_A], label: 'session- 前缀' },
    { query: `session_${UUID_A.toUpperCase()}`, want: [UUID_A], label: 'session_ 前缀 + 大写字面' },
    { query: UUID_A.slice(0, 8).toUpperCase(), want: [UUID_A], label: '裸短名（大写）' },
    { query: UUID_A.toUpperCase(), want: [UUID_A], label: '完整 UUID 大写' },
    { query: 'deadbeef', want: [], label: '不存在的片段' },
  ]
  for (const { query, want, label } of cases) {
    // normalized 传原样（不预先小写）：匹配函数必须自己折叠大小写。
    assert.deepEqual(
      ids(filterTitleRows(UUID_ROWS, { normalized: query, archivedFilter: 'all', dateRange: {} })),
      want,
      label,
    )
  }
})

test('UUID 命中仍串联归档域与日期区间，空串不过滤', () => {
  const hit = (input) => ids(filterTitleRows(UUID_ROWS, { normalized: '9a1b2c3d', ...input }))
  assert.deepEqual(hit({ archivedFilter: 'all', dateRange: {} }), [UUID_ARCHIVED, UUID_OUTSIDE], '同族两行都命中')
  assert.deepEqual(hit({ archivedFilter: 'active', dateRange: {} }), [UUID_OUTSIDE], '归档域先排掉归档行')
  assert.deepEqual(hit({ archivedFilter: 'archived', dateRange: {} }), [UUID_ARCHIVED], '归档域只留归档行')
  assert.deepEqual(hit({ archivedFilter: 'all', dateRange: { from: 2000, to: 3000 } }), [UUID_ARCHIVED], '日期区间先排掉区间外行')
  assert.deepEqual(hit({ archivedFilter: 'active', dateRange: { from: 2000, to: 3000 } }), [], '归档 + 日期同时生效')
  assert.deepEqual(
    ids(filterTitleRows(UUID_ROWS, { normalized: '', archivedFilter: 'all', dateRange: {} })),
    UUID_ROWS.map((row) => row.sessionId),
    '空串不过滤（含 UUID 行）',
  )
})

test('不修改入参数组', () => {
  const snapshot = ROWS.map((row) => ({ ...row }))
  filterTitleRows(ROWS, { normalized: 'alpha', archivedFilter: 'active', dateRange: NARROW })
  assert.deepEqual(ROWS, snapshot, 'filter 必须返回新数组，不得原地删改语料')
})
