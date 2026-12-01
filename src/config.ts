/**
 * Pure shared config surface for dsh-search-index.
 *
 * Kept schemastery-free so the browser bundle can import it directly (the
 * host half owns the schemastery schema in src/index.ts). The settings
 * namespace reuses the same shape, so a value admitted at one surface is
 * admitted at the other — same pattern as dsh-thinking-levels' thinking-level.ts.
 */

/** Default mode of the sidebar search panel when it opens. */
export type SwitchSearchDefaultMode = 'title' | 'content'

/** Runtime-adjustable plugin configuration (settings namespace + composition entry). */
export interface SwitchSearchConfig {
  /** Whether the search plugin is active at all. */
  enabled: boolean
  /** Which search mode the panel opens in by default. */
  defaultMode: SwitchSearchDefaultMode
  /** Whether the independent index auto-syncs from the corpus in the background. */
  autoSync?: boolean
  /** Incremental sync interval in ms (watermark polling). */
  syncIntervalMs?: number
  /** How many archived index files a rebuild keeps. */
  archiveKeep?: number
  /** Optional absolute directory for the independent index files. */
  indexDir?: string
  /**
   * 语料源(T7.1)：'drs'(缺省)=dsh-reference-session-collector 投影库(docs 直插；
   * 内容搜索硬依赖，DRS 不可达 → 显式报错，不回退本地索引)；
   * 'native'=sessionQuery + 转录文件兜底（仅标题/头部元数据面可用）。
   */
  corpusSource?: 'native' | 'drs'
  /** DRS 投影库 API 基址；空=自动（首个 trustedHosts 条目，再退 http://127.0.0.1:8080）。 */
  drsBaseUrl?: string
  /**
   * 内容检索的通道选择（与 `corpusSource` 正交：后者管同步语料源，本项管搜索面）：
   * - `auto`（缺省）=先 HTTP，失败降级进程内只读臂；
   * - `http`=只走 HTTP（旧行为，便于排查）；
   * - `in-process`=只走进程内只读臂（桌面版强制离线通道）。
   */
  contentTransport?: 'auto' | 'http' | 'in-process'
  /**
   * 是否记住上次的搜索现场（关键词、筛选、滚动位置、面板模式）。
   *
   * 出厂 **关**：不改变升级前的行为，也符合「记忆用户输入需要在设置里被同意」。
   * 关闭时不写快照，并清掉已有快照——否则用户关掉开关再打开，会恢复一个
   * 「关开关之前」的旧现场，语义错乱。
   */
  rememberQuery?: boolean
  /**
   * 两轮同步起点之间的最小间隔（issue #7）。窗口内多出来的 UI/定时请求合并成
   * 一轮——否则「面板每列举一次就同步一轮」会把同步成本挂到交互频率上。
   */
  minPassGapMs?: number
  /** 单轮最多重读的会话数（issue #7）。超出的进 retryQueue，下一轮优先处理。 */
  maxReadsPerPass?: number
  /**
   * 只跑脏轮（issue #7）：true = 有 `session/event` 写入才同步，另加
   * `fullScanEveryMs` 兜底全量；false = 退回 0.8.6 的「每个周期必跑一轮」。
   */
  syncDirtyOnly?: boolean
  /** 兜底全量扫描间隔（issue #7）：脏轮模式下多久无条件扫一次，防漏检外部写入。 */
  fullScanEveryMs?: number
}

/** Defaults when nothing is configured. */
export const DEFAULT_CONFIG: Required<SwitchSearchConfig> = {
  enabled: true,
  defaultMode: 'title',
  autoSync: true,
  syncIntervalMs: 30_000,
  archiveKeep: 2,
  indexDir: '',
  corpusSource: 'drs',
  drsBaseUrl: '',
  contentTransport: 'auto',
  rememberQuery: false,
  minPassGapMs: 2_000,
  maxReadsPerPass: 64,
  syncDirtyOnly: true,
  fullScanEveryMs: 300_000,
}

/** The settings namespace the host half registers (kept in lockstep with src/index.ts). */
export const SWITCH_SEARCH_SETTINGS_NAMESPACE = 'switch-search'

/** 别名：与 DEFAULT_CONFIG 同值（合并包时代的命名，拆回后保留调用面）。 */
export const SWITCH_DEFAULT_CONFIG = DEFAULT_CONFIG
