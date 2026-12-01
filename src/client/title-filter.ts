/**
 * 标题模式的本地筛选（issue #6）。
 *
 * 三步是**串联**的：归档域 → 日期区间 → 关键词。曾经的写法在关键词非空时
 * 从域名结果重新起算（`byDomain.filter`），日期区间被整段绕过 —— 用户填了
 * 起止日期却仍看到区间外的会话。
 *
 * 语义（与面板 chip / 宿主字段一致）：
 * - 归档位只有 `=== true` 算归档；`undefined`（旧宿主半缺省该字段）按活跃。
 * - 日期区间左闭右开：`from` 含当日 00:00，`to` 为结束日次日 00:00。
 * - 关键词大小写不敏感，命中标题或 cwd 任一即可；空串表示不过滤。
 */
import type { HostSessionItem } from './host-api.ts'

/** 检索域 chip（全部 / 活跃 / 归档）。 */
export type TitleArchivedDomain = 'all' | 'active' | 'archived'

/** 标题行筛选输入（日期已折算成毫秒边界，缺项即不设限）。 */
export interface TitleFilterInput {
  /** 已 trim + 小写的查询串。 */
  normalized: string
  archivedFilter: TitleArchivedDomain
  dateRange: { from?: number; to?: number }
}

/**
 * 对标题语料做本地筛选。
 * @param sessions - `list-sessions` 返回的语料行。
 * @param input - 归档域、关键词与日期边界。
 * @returns 同时满足三个条件的新数组（不改原数组）。
 */
export function filterTitleRows(
  sessions: readonly HostSessionItem[],
  input: TitleFilterInput,
): HostSessionItem[] {
  const { normalized, archivedFilter, dateRange } = input
  return sessions.filter(item => {
    // 1. 归档域：`undefined` 按活跃（旧数据形状兼容）。
    if (archivedFilter === 'active' && item.archived === true) return false
    if (archivedFilter === 'archived' && item.archived !== true) return false
    // 2. 日期区间：左闭右开，结束日含当天。
    if (dateRange.from !== undefined && item.updatedAt < dateRange.from) return false
    if (dateRange.to !== undefined && item.updatedAt >= dateRange.to) return false
    // 3. 关键词：空串不过滤。
    if (normalized === '') return true
    return item.title.toLowerCase().includes(normalized)
      || item.cwd.toLowerCase().includes(normalized)
  })
}
