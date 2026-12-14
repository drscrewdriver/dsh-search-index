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
 * - 关键词大小写不敏感，命中标题、cwd 或 sessionId 任一即可；查询带 `session-` /
 *   `session_` 前缀时剥掉前缀后再比一次 sessionId（会话卡片常以该前缀展示 UUID）。
 *   空串表示不过滤。
 */
import type { HostSessionItem } from './host-api.ts'

/** 检索域 chip（全部 / 活跃 / 归档）。 */
export type TitleArchivedDomain = 'all' | 'active' | 'archived'

/** 标题行筛选输入（日期已折算成毫秒边界，缺项即不设限）。 */
export interface TitleFilterInput {
  /** 查询串（`matchesSessionText` 内部折叠大小写，调用方不必预先小写）。 */
  normalized: string
  archivedFilter: TitleArchivedDomain
  dateRange: { from?: number; to?: number }
}

/** 查询侧可能带的 `session-` / `session_` 前缀（剥一次得到裸 UUID / 短名）。 */
const SESSION_PREFIX = /^session[-_]/u

/**
 * 判定一行是否命中标题模式的**文本**条件（归档域与日期区间由调用方串联）。
 * @param item - 语料行（只读 title / cwd / sessionId）。
 * @param normalized - 查询串，大小写任意；空串视为全部命中。
 * @returns 标题、cwd 或 sessionId 任一命中即为 true。
 */
export function matchesSessionText(item: HostSessionItem, normalized: string): boolean {
  const needle = normalized.trim().toLowerCase()
  if (needle === '') return true
  // `session-<uuid>` 与裸 uuid 都算命中：粘贴卡片 ID 时前缀不参与比较。
  const bare = needle.replace(SESSION_PREFIX, '')
  const id = item.sessionId.toLowerCase()
  return item.title.toLowerCase().includes(needle)
    || item.cwd.toLowerCase().includes(needle)
    || id.includes(needle)
    || (bare !== '' && id.includes(bare))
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
    // 3. 关键词：空串不过滤；标题 / cwd / sessionId 任一命中即可。
    return matchesSessionText(item, normalized)
  })
}
