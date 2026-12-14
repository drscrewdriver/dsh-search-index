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
import type { HostSessionItem } from './host-api.ts';
/** 检索域 chip（全部 / 活跃 / 归档）。 */
export type TitleArchivedDomain = 'all' | 'active' | 'archived';
/** 标题行筛选输入（日期已折算成毫秒边界，缺项即不设限）。 */
export interface TitleFilterInput {
    /** 查询串（`matchesSessionText` 内部折叠大小写，调用方不必预先小写）。 */
    normalized: string;
    archivedFilter: TitleArchivedDomain;
    dateRange: {
        from?: number;
        to?: number;
    };
}
/**
 * 判定一行是否命中标题模式的**文本**条件（归档域与日期区间由调用方串联）。
 * @param item - 语料行（只读 title / cwd / sessionId）。
 * @param normalized - 查询串，大小写任意；空串视为全部命中。
 * @returns 标题、cwd 或 sessionId 任一命中即为 true。
 */
export declare function matchesSessionText(item: HostSessionItem, normalized: string): boolean;
/**
 * 对标题语料做本地筛选。
 * @param sessions - `list-sessions` 返回的语料行。
 * @param input - 归档域、关键词与日期边界。
 * @returns 同时满足三个条件的新数组（不改原数组）。
 */
export declare function filterTitleRows(sessions: readonly HostSessionItem[], input: TitleFilterInput): HostSessionItem[];
//# sourceMappingURL=title-filter.d.ts.map