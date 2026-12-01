/**
 * Watermark-driven incremental sync between the live-preferred sessionQuery
 * corpus and the independent switch-search index.
 *
 * One pass lists the logical corpus, diffs stored `version` watermarks, and
 * re-reads only new or changed sessions. Per-session failures are isolated and
 * reported; one broken log never stalls the whole sync.
 */
import type { SwitchIndexEngine } from './engine.ts'
import { extractTitleFromEvents, type SwitchRawEvent } from './extract.ts'

/** 标题折叠的分块大小（一次 readTitleSnapshots 的 id 数上限,防整批一坏全坏）。 */
const TITLE_CHUNK = 50

/** The sessionQuery faces the sync reads (structural mirrors). */
export interface SwitchSyncSessionQuery {
  listSessions(): Promise<readonly { header: { id: string; version: number; createdAt?: number; cwd?: string } }[]>
  readSession(sessionId: string): Promise<{
    session: { id: string; version: number; createdAt?: number; cwd?: string }
    events: readonly SwitchRawEvent[]
  }>
  readTitleSnapshots?(sessionIds: readonly string[]): Promise<readonly {
    status: 'fulfilled' | 'rejected'
    value?: { session: { id: string }; title?: { title: string } }
  }[]>
}

/** Live sync progress reported to the status endpoint. */
export interface SwitchSyncState {
  /** What the syncer is doing right now. */
  state: 'idle' | 'syncing' | 'error'
  /** Epoch ms of the last completed pass. */
  lastSyncAt: number
  /** Sessions currently in the index. */
  indexed: number
  /** Sessions seen in the corpus at the last pass. */
  total: number
  /** Sessions re-read in the last pass. */
  updated: number
  /** Per-session failures from the last pass. */
  failures: { sessionId: string; error: string }[]
  /** 补录后仍「有表头无正文」的行数（hollow 体检面,含合法真空会话）。 */
  hollow: number
  /** Last pass error (whole-pass abort), if any. */
  error?: string
  /** 上一轮因预算未读完、留待下一轮的会话数（issue #7）。 */
  pending: number
  /** 上一轮总耗时（ms）。 */
  lastPassMs: number
  /** 上一轮语料列举耗时（ms）——宿主无列表缓存时这里会明显偏高。 */
  lastListMs: number
  /** 上一轮实际重读的会话数（真·IO 量,不是语料总数）。 */
  lastReadCount: number
  /** 最近 60 秒内开始的轮数：空闲态应当为 0。 */
  passesLastMinute: number
}

/** 同步节奏调参（issue #7）。缺省值即生产默认。 */
export interface SwitchSyncTuning {
  /** 两轮起点之间的最小间隔。窗口内的请求合并成一轮，避免 UI 连点放大成 N 轮全量同步。 */
  minPassGapMs: number
  /** 单轮最多重读的会话数。超出的留在 retryQueue，下一轮优先处理。 */
  maxReadsPerPass: number
}

/** 生产默认调参（与 cordis Config 缺省一致）。 */
export const DEFAULT_SYNC_TUNING: SwitchSyncTuning = {
  minPassGapMs: 2_000,
  maxReadsPerPass: 64,
}

/**
 * 定时器到点时的决策（issue #7）：返回 true 才真的请求一轮同步。
 *
 * 抽成纯函数是为了让「稳态不空转」这条契约可以被单测钉住——它埋在 setInterval
 * 回调里时只能靠肉眼看，回归时没有任何信号。
 *
 * @param input - 当前配置 + 脏标记状态 + 时刻。
 * @returns 是否该在本次到点起一轮。
 */
export function shouldSyncNow(input: {
  autoSync: boolean
  syncDirtyOnly: boolean
  fullScanEveryMs: number
  lastSyncAt: number
  pendingWork: boolean
  now: number
}): boolean {
  if (!input.autoSync) return false
  // 回退开关：关掉脏轮即退回 0.8.6 的「每个周期必跑一轮」。
  if (!input.syncDirtyOnly) return true
  // 有事件写入 / 有预算欠账 → 必须跑。
  if (input.pendingWork) return true
  // 都没有：只在兜底窗口到点后跑一次，防离线外部写入漏检。
  return input.now - input.lastSyncAt >= Math.max(0, input.fullScanEveryMs)
}

/**
 * The official archive-set face (workspaceRegistry mirror): read-only.
 * Resolved lazily per pass — the registry may mount after this plugin.
 */
export interface SwitchArchiveSource {
  readonly archivedSessionIds: readonly string[]
}

/** DRS 语料头(依赖倒置端口;真身 = drs-source.ts 的 DrsCorpusSource)。 */
export interface SwitchDrsCorpusHead {
  sessionId: string
  /** 水位代理 = DRS sessions.artifact_mtime_ms(日志重写必 bump)。 */
  version: number
  title: string
  cwd: string
  updatedAt: number
  archived: boolean
}

/** DRS 检索臂文档(surface 已折算引擎字符串域;切分由引擎重算)。 */
export interface SwitchDrsCorpusDoc {
  seq: number
  type: string
  surface: string
  time: number
  text: string
}

/**
 * DRS 语料源端口(T7.1):corpusSource='drs' 时语料改从
 * dsh-reference-session-collector 投影库取,docs 直插引擎;不可达时整轮回退原生
 * sessionQuery + 文件兜底链路。单测注入普通对象。
 */
export interface SwitchDrsCorpusSource {
  listSessions(): Promise<readonly SwitchDrsCorpusHead[]>
  readSession(sessionId: string): Promise<{ head: SwitchDrsCorpusHead; docs: readonly SwitchDrsCorpusDoc[] } | undefined>
}

/**
 * One watermark syncer bound to one open engine. `poll()` is re-entrant-safe:
 * overlapping calls collapse into the running pass.
 */
export class SwitchWatermarkSync {
  private running: Promise<SwitchSyncState> | undefined
  /** 上一轮起点（0 = 尚未跑过）。request() 用它算合并窗口。 */
  private lastPassStartAt = 0
  /** 合并窗口的定时器：窗口内多出来的请求只挂一个。 */
  private wakeTimer: ReturnType<typeof setTimeout> | undefined
  /** 跑着的时候又来的请求：本轮结束后补一轮（不丢,但也不叠加）。 */
  private queued = false
  /** 事件流有新写入（issue #7）。定时器据此决定要不要真跑一轮。 */
  private dirty = false
  /** 上轮预算没读完的会话 id（FIFO,下一轮优先）。 */
  private retryQueue: string[] = []
  /** retryQueue 的去重索引——同一 id 在同一轮里可能被「欠账补推」撞到两次。 */
  private readonly retryQueued = new Set<string>()
  /** 最近起轮时间戳（裁到 60s 窗口）,用于 passesLastMinute。 */
  private passStarts: number[] = []
  /** 本轮已重读的会话数（poll 收尾时写进 state.lastReadCount）。 */
  private readsDone = 0
  /** listSessions 偏慢的提示只打一次,别刷屏。 */
  private listSlowLogged = false
  /**
   * 本进程已确认「重读过且产出仍为 0 docs」的会话（键 id@version）。
   * 无可索引文本是合法终态——没有这份缓存,hollow 补录判据会把真空会话
   * 每轮完整重读一次（热循环）。宿主重启后缓存归零,最多各重读一次。
   */
  private readonly confirmedEmpty = new Set<string>()
  private static emptyKey(sessionId: string, version: number): string {
    return `${sessionId}@${String(version)}`
  }
  private readonly state: SwitchSyncState = {
    state: 'idle',
    lastSyncAt: 0,
    indexed: 0,
    total: 0,
    updated: 0,
    failures: [],
    hollow: 0,
    pending: 0,
    lastPassMs: 0,
    lastListMs: 0,
    lastReadCount: 0,
    passesLastMinute: 0,
  }

  /**
   * @param readSessionFromFile - 可选的**文件级兜底读取器**（管家 health 侧的
   * 多帧 zstd 读取器）：sessionQuery.readSession 对某些会话（典型:归档会话,
   * 或服务面退化）失败时改读转录文件。返回 undefined 表示文件也不可用。
   */
  constructor(
    private readonly engine: SwitchIndexEngine,
    private readonly sessionQuery: SwitchSyncSessionQuery,
    private readonly readArchiveSource?: () => SwitchArchiveSource | undefined,
    private readonly log?: (msg: string) => void,
    private readonly readSessionFromFile?: (sessionId: string) => Promise<{
      session: { id: string; version: number; createdAt?: number; cwd?: string }
      events: readonly SwitchRawEvent[]
    } | undefined>,
    /**
     * 第三标题源（可选）:官方投影缓存里的 title 行。事件流没有 session/title
     * 的老会话,快照服务又整片不可用时,这是最后兜底。
     */
    private readonly readProjectionTitle?: (sessionId: string) => string,
    /**
     * DRS 语料源（可选,T7.1）:提供时每轮先走 DRS 轮(docs 直插);DRS 整轮
     * 失败（网络/路由/包络）自动回退原生 sessionQuery + 文件兜底。
     */
    private readonly drsSource?: SwitchDrsCorpusSource,
    /**
     * 同步节奏调参（issue #7）。缺省用 DEFAULT_SYNC_TUNING；宿主侧把
     * cordis 配置读进来即可热生效。
     */
    private readonly tuning: () => SwitchSyncTuning = () => DEFAULT_SYNC_TUNING,
  ) {

  }

  /** 事件流有新写入：定时器下一次到点才决定要不要真跑（不直接起轮）。 */
  markDirty(): void {
    this.dirty = true
  }

  /** 是否处于「有未落盘的写入」状态（供定时器判断）。 */
  hasPendingWork(): boolean {
    return this.dirty || this.retryQueue.length > 0
  }

  /** 登记一条预算欠账（去重：同一 id 只排一次）。 */
  private enqueueRetry(sessionId: string): void {
    if (this.retryQueued.has(sessionId)) return
    this.retryQueued.add(sessionId)
    this.retryQueue.push(sessionId)
  }

  /**
   * 请求一次同步（issue #7）：与上轮起点间隔不足 `minPassGapMs` 时合并到窗口
   * 末尾；正在跑时只记一个「跑完再补一轮」，不叠加。
   *
   * UI 每列举一次就 poll 一轮是最初的写法——那让同步成本挂在交互频率上，
   * 大语料下表现为持续空转。合并窗口把上限钉死在 1/minPassGapMs。
   * @param reason - 触发来源（仅用于日志/排查）。
   */
  request(reason: 'ui' | 'tui' | 'timer' | 'budget' | 'dirty'): void {
    if (this.running !== undefined) {
      this.queued = true
      this.log?.(`sync request(${reason}) while syncing: queued`)
      return
    }
    const gap = Math.max(0, this.tuning().minPassGapMs)
    const since = this.lastPassStartAt === 0 ? gap : Date.now() - this.lastPassStartAt
    if (since >= gap) {
      void this.poll().catch(() => {})
      return
    }
    if (this.wakeTimer !== undefined) return
    this.wakeTimer = setTimeout(() => {
      this.wakeTimer = undefined
      void this.poll().catch(() => {})
    }, gap - since)
    // 不让一个待跑的定时器把进程钉住（CLI 场景尤其重要）。
    this.wakeTimer.unref?.()
  }

  /** 卸载清理：取消待跑的合并窗口，避免插件停用后仍触发一轮。 */
  dispose(): void {
    if (this.wakeTimer !== undefined) {
      clearTimeout(this.wakeTimer)
      this.wakeTimer = undefined
    }
    this.queued = false
    this.dirty = false
    this.retryQueue = []
    this.retryQueued.clear()
  }

  /**
   * 读取一个会话的日志:服务面优先,失败落文件兜底。两条路都失败时抛最后
   * 一个错误,由调用方按会话隔离记失败。
   */
  private async readSessionLog(header: { id: string; version: number; createdAt?: number; cwd?: string }): Promise<{
    session: { id: string; version: number; createdAt?: number; cwd?: string }
    events: readonly SwitchRawEvent[]
  }> {
    try {
      return await this.sessionQuery.readSession(header.id)
    } catch (serviceError) {
      if (this.readSessionFromFile === undefined) throw serviceError
      const fromFile = await this.readSessionFromFile(header.id)
      if (fromFile !== undefined) {
        this.log?.(`session ${header.id}: sessionQuery read failed, served from transcript file (${String(serviceError instanceof Error ? serviceError.message : serviceError)})`)
        return fromFile
      }
      throw serviceError
    }
  }

  /** Current progress snapshot (cloned). */
  snapshot(): SwitchSyncState {
    return { ...this.state, failures: [...this.state.failures] }
  }

  /**
   * Fold titles for an explicit id set without running a full pass.
   *
   * Used by the `session/title` event listener so a rename lands immediately
   * rather than at the next poll. It deliberately leaves watermarks alone: a
   * title-only refresh can never make the index claim content it has not read,
   * and the next poll still re-ingests the session off its bumped version.
   * Safe for unknown ids — the header write is a no-op when no row exists.
   * @param sessionIds - sessions whose titles should be re-folded.
   */
  async refreshTitles(sessionIds: readonly string[]): Promise<void> {
    await this.backfillTitles(sessionIds)
  }

  /**
   * Run one incremental pass (or await the running one).
   * @returns the state after the pass completes.
   */
  poll(): Promise<SwitchSyncState> {
    if (this.running !== undefined) return this.running
    const startedAt = Date.now()
    // 起轮点即合并窗口的锚：request() 用它算「距上轮多久」。
    this.lastPassStartAt = startedAt
    this.dirty = false
    this.readsDone = 0
    this.passStarts.push(startedAt)
    this.prunePassStarts(startedAt)
    this.running = this.runTrackedPass(startedAt)
    return this.running
  }

  /**
   * 跑一轮并收尾：观测字段必须在本轮结束**之后**结算，快照也要在结算之后取，
   * 否则调用方拿到的 lastReadCount 永远是 0（首版就是这么错过的）。
   * @param startedAt - 本轮的起轮点。
   */
  private async runTrackedPass(startedAt: number): Promise<SwitchSyncState> {
    try {
      await this.runPass()
    } finally {
      const now = Date.now()
      this.state.lastPassMs = now - startedAt
      this.state.passesLastMinute = this.countPassesLastMinute(now)
      this.state.lastReadCount = this.readsDone
      this.state.pending = this.retryQueue.length
      this.running = undefined
    }
    const snapshot = this.snapshot()
    // 跑着的时候来过的请求 / 预算欠账：补一轮（仍受 minPassGapMs 约束，不会连环）。
    if (this.queued || this.retryQueue.length > 0) {
      this.queued = false
      this.request('budget')
    }
    return snapshot
  }

  /** 裁掉 60s 窗口外的起轮时间戳。 */
  private prunePassStarts(now: number): void {
    const cutoff = now - 60_000
    while (this.passStarts.length > 0 && this.passStarts[0]! < cutoff) this.passStarts.shift()
  }

  /** 最近 60s 内开始的轮数（空闲稳态应为 0）。 */
  private countPassesLastMinute(now: number): number {
    this.prunePassStarts(now)
    return this.passStarts.length
  }

  private async runPass(): Promise<SwitchSyncState> {
    this.state.state = 'syncing'
    const passStart = Date.now()
    try {
      // DRS 语料轮(T7.1):corpusSource='drs' 时语料从 dsh-reference-session-collector
      // 投影库取(docs 直插)。整轮失败(网络/路由/包络)→ 回退原生链路,一次
      // 轮询永远有产出;水位语义切换的首轮全量重灌是有意的(mode switch 代价)。
      if (this.drsSource !== undefined) {
        try {
          return await this.runDrsPass(passStart)
        } catch (drsError) {
          this.log?.(`DRS corpus pass failed, falling back to native sessionQuery: ${String(drsError instanceof Error ? drsError.message : drsError)}`)
        }
      }
      const listStart = Date.now()
      const records = await this.sessionQuery.listSessions()
      // 观测（issue #7）：列举耗时是「宿主有没有列表缓存」的直接指标。
      this.state.lastListMs = Date.now() - listStart
      if (this.state.lastListMs > 200 && !this.listSlowLogged) {
        this.listSlowLogged = true
        this.log?.(`sessionQuery.listSessions 耗时 ${this.state.lastListMs}ms：宿主无列表缓存，建议升级 dsh >= 0.2.3-alpha.1（含 revision 键缓存）`)
      }
      this.state.total = records.length
      // 官方归档集合：纯 flag 翻转（R1 合表复用语义——归档保留 docs,恢复不重灌）。
      // Registry absent -> no-op。
      const archiveSource = this.readArchiveSource?.()
      const archivedSet = new Set(archiveSource?.archivedSessionIds ?? [])
      this.engine.setArchived(archivedSet)
      const failures: { sessionId: string; error: string }[] = []
      let updated = 0
      const changedIds: string[] = []

      // ── issue #7：单轮重读预算 ────────────────────────────────────────
      // 逐会话 `sessionQuery.readSession()` 在宿主侧每次都要重新列举整个语料
      // （corpus.load → listPersisted），于是「一轮读 K 个」的真实代价是 O(K×N)
      // 而不是 O(K)。预算把单轮占用钉住，欠账进 retryQueue 下一轮优先处理。
      const budget = Math.max(1, this.tuning().maxReadsPerPass)
      let reads = 0
      const headerById = new Map(records.map(record => [record.header.id, record.header]))

      /**
       * 读一个会话并入索引（含 issue #1 的 hollow 判据与归档分支差异）。
       * 预算耗尽时只登记欠账，不读。
       */
      const ingest = async (
        header: { id: string; version: number; createdAt?: number; cwd?: string },
        archived: boolean,
      ): Promise<void> => {
        const existing = this.engine.getSession(header.id)
        if (archived) {
          // 归档分支：不比对 version（-1 占位），只看「是否已有正文/已确认真空」。
          if (existing !== undefined) {
            const key = SwitchWatermarkSync.emptyKey(header.id, existing.version)
            if (this.confirmedEmpty.has(key) || this.engine.hasSessionDocs(header.id)) return
          }
        } else {
          // 归档与活跃同一读取通路：readSession 对归档会话是 replay-validate 不激活
          // （宿主 session-query 保证）。归档正文因此入索引（可被 archived 域检索）。
          // issue #1:hollow 行（有表头无正文）不被 version 对齐豁免——除非已确认
          // 重读过且产出就是空（confirmedEmpty）。
          const emptyKey = SwitchWatermarkSync.emptyKey(header.id, header.version)
          if (existing !== undefined && existing.version === header.version
            && (this.confirmedEmpty.has(emptyKey) || this.engine.hasSessionDocs(header.id))) return
        }
        if (reads >= budget) {
          this.enqueueRetry(header.id)
          return
        }
        reads += 1
        this.readsDone += 1
        changedIds.push(header.id)
        try {
          const log = await this.readSessionLog(header)
          const produced = this.engine.upsertSession({
            sessionId: header.id,
            version: archived ? log.session.version : header.version,
            cwd: log.session.cwd ?? header.cwd ?? '',
            updatedAt: log.session.createdAt ?? header.createdAt ?? 0,
            // 标题基础层:事件流白拿（归档 id 也能拿到）;快照折叠只做精修。
            title: extractTitleFromEvents(log.events),
            events: log.events,
            // 新行插入时带上归档标记（ON CONFLICT 不动旧行的 flag,翻转仍归
            // setArchived）—— 免掉"插行要等下一轮 setArchived 才翻 flag"的单轮滞后。
            archived: archived ? true : archivedSet.has(header.id),
          })
          const key = SwitchWatermarkSync.emptyKey(header.id, archived ? log.session.version : header.version)
          if (produced === 0) this.confirmedEmpty.add(key)
          else this.confirmedEmpty.delete(key)
          updated += 1
        } catch (err) {
          const detail = String(err instanceof Error ? err.message : err)
          failures.push({ sessionId: header.id, error: archived ? `archived: ${detail}` : detail })
        }
      }

      // 上轮欠账优先：只保留本轮语料里仍存在的 id（已消失的交给删除扫尾）。
      const retryFirst = [...new Set(this.retryQueue)].filter(id => headerById.has(id))
      this.retryQueue = []
      this.retryQueued.clear()
      for (const id of retryFirst) await ingest(headerById.get(id)!, false)
      // 其余语料（retryFirst 里的会因 skip 判据自然空转，成本仅一次引擎读）。
      for (const record of records) await ingest(record.header, false)
      // 归档覆盖:某些宿主线的 listSessions 可能不含归档会话 —— 归档集合里的
      // id 若还没有索引行,这里显式补齐（readSession 对归档是 replay-validate,
      // 失败时走文件兜底）。
      for (const archivedId of archivedSet) await ingest({ id: archivedId, version: -1 }, true)
      // Drop sessions that vanished from the corpus —— 但**归档集合里的行不删**：
      // 某些宿主线的 listSessions 可能过滤归档,归档集合才是删除真值（purge 会把
      // id 从归档数组里摘掉,彼时下一轮自然清行）。
      const corpusIds = new Set(records.map(record => record.header.id))
      // F5（issue #7）：整表列举每轮只做一次，删除巡检与空标题扫尾复用同一份快照。
      // 标题是否已落地用 getSession 逐行复核（行级读是内存操作），免得「快照之后
      // 才被 backfillTitles 填上」的行挤占扫尾配额。
      const listed = this.engine.listIndexedSessions()
      for (const indexed of listed) {
        if (!corpusIds.has(indexed.sessionId) && !archivedSet.has(indexed.sessionId)) {
          this.engine.removeSession(indexed.sessionId)
        }
      }
      await this.backfillTitles(changedIds)
      // 空标题扫尾:重建行/老会话可能没有 session/title 事件,快照精修后仍空
      // 的行用投影缓存兜底。每轮封顶 100 行,标题落地后集合自然收缩。
      const emptyTitles = listed
        .filter((session) => {
          // 行可能在上一段删除巡检里被移掉：以当前行状态为准，别把已删行算进扫尾。
          const row = this.engine.getSession(session.sessionId)
          return row !== undefined && row.title.trim() === ''
        })
        .map(session => session.sessionId)
        .slice(0, 100)
      if (emptyTitles.length > 0) {
        await this.backfillTitles(emptyTitles)
        let filled = 0
        for (const id of emptyTitles) {
          const row = this.engine.getSession(id)
          if (row !== undefined && row.title.trim() !== '') continue
          const fromProjection = this.readProjectionTitle?.(id) ?? ''
          if (fromProjection.trim() !== '') {
            this.engine.updateSessionHeader({ sessionId: id, title: fromProjection })
            filled += 1
          }
        }
        if (filled > 0) this.log?.(`title sweep: ${filled}/${emptyTitles.length} filled from projection cache`)
      }
      this.state.updated = updated
      this.state.failures = failures
      this.state.indexed = this.engine.countSessions()
      this.state.hollow = this.engine.listHollowSessions().length
      this.state.lastSyncAt = Date.now()
      this.state.state = 'idle'
      this.state.error = undefined
      this.log?.(`sync pass: scanned=${this.state.total} updated=${updated} archived=${archivedSet.size} failures=${failures.length} indexed=${this.state.indexed} hollow=${this.state.hollow} duration=${Date.now() - passStart}ms driver=${this.engine.driverLabel}`)
    } catch (err) {
      this.state.state = 'error'
      this.state.error = String(err instanceof Error ? err.message : err)
      this.log?.(`sync pass FAILED: ${this.state.error}`)
    }
    return this.snapshot()
  }

  /**
   * DRS 语料轮(T7.1):语料头从 DRS `op=sessions` 分页拉取,水位
   * diff(version=artifact_mtime_ms)后按会话 `op=session&fields=search`
   * 取检索臂 docs 直插引擎(upsertSessionDocs)。归档集合改用 DRS 行的
   * archived 旗标(DRS sync 本就只读跟随 workspace.json,同源);标题直接
   * 采 DRS 行(投影侧同一 extractTitleFromEvents 视界),不再走快照精修。
   * 每会话失败隔离语义与原生轮一致;无可索引文本仍进 confirmedEmpty 缓存。
   */
  private async runDrsPass(passStart: number): Promise<SwitchSyncState> {
    const source = this.drsSource
    if (source === undefined) throw new Error('DRS corpus source unavailable')
    const headsStart = Date.now()
    const heads = await source.listSessions()
    this.state.lastListMs = Date.now() - headsStart
    this.state.total = heads.length
    const archivedSet = new Set(heads.filter(head => head.archived).map(head => head.sessionId))
    this.engine.setArchived(archivedSet)
    const failures: { sessionId: string; error: string }[] = []
    let updated = 0
    for (const head of heads) {
      // T7.3 直连语义：DRS 轮只维护 sessions 头水位（标题/目录/末时间/归档）——
      // 内容检索走 op=search&group=session 直连，本地 docs/docs_fts 退役不新增。
      const existing = this.engine.getSession(head.sessionId)
      if (existing !== undefined && existing.version === head.version) continue
      try {
        this.engine.upsertSessionHead({
          sessionId: head.sessionId,
          version: head.version,
          title: head.title,
          cwd: head.cwd,
          updatedAt: head.updatedAt,
          archived: head.archived,
        })
        updated += 1
      } catch (err) {
        failures.push({ sessionId: head.sessionId, error: `drs: ${String(err instanceof Error ? err.message : err)}` })
      }
    }
    // 删除扫尾与原生轮同款:DRS 语料集里消失且未归档的行移除(DRS 侧保留
    // 已删目录的行时,这里自然不触发——删除真值仍以语料集为准)。
    const corpusIds = new Set(heads.map(head => head.sessionId))
    for (const indexed of this.engine.listIndexedSessions()) {
      if (!corpusIds.has(indexed.sessionId) && !archivedSet.has(indexed.sessionId)) {
        this.engine.removeSession(indexed.sessionId)
      }
    }
    this.state.updated = updated
    this.state.failures = failures
    this.state.indexed = this.engine.countSessions()
    this.state.hollow = this.engine.listHollowSessions().length
    this.state.lastSyncAt = Date.now()
    this.state.state = 'idle'
    this.state.error = undefined
    this.log?.(`sync pass(DRS): scanned=${this.state.total} updated=${updated} archived=${archivedSet.size} failures=${failures.length} indexed=${this.state.indexed} hollow=${this.state.hollow} duration=${Date.now() - passStart}ms driver=${this.engine.driverLabel}`)
    return this.snapshot()
  }

  /**
   * Fold latest titles for changed sessions into the index header rows.
   *
   * beta.4 教训:整批一次调用,任何一个坏 id（典型:归档 id）让整个 promise
   * reject,catch 一吞就是**全部**标题丢失。改为分块 + 块失败时逐 id 重试 ——
   * 单点坏 id 最多损失它自己的精修标题（入索引时的 extractTitleFromEvents
   * 基础层仍然在）。
   */
  private async backfillTitles(sessionIds: readonly string[]): Promise<void> {
    const readTitles = this.sessionQuery.readTitleSnapshots
    if (readTitles === undefined || sessionIds.length === 0) return
    const ids = [...new Set(sessionIds)]
    const foldOne = (observation: { status: 'fulfilled' | 'rejected'; value?: { session: { id: string }; title?: { title: string } } }): void => {
      if (observation.status !== 'fulfilled' || observation.value === undefined) return
      const title = observation.value.title?.title
      // 归档行的标题同样折叠（归档会话仍可改名,索引标题要跟上）。
      if (typeof title === 'string' && title.trim().length > 0) {
        this.engine.updateSessionHeader({ sessionId: observation.value.session.id, title })
      }
    }
    for (let start = 0; start < ids.length; start += TITLE_CHUNK) {
      const chunk = ids.slice(start, start + TITLE_CHUNK)
      try {
        const observations = await readTitles(chunk)
        observations.forEach(foldOne)
      } catch {
        // 整块失败 → 逐 id 重试,坏 id 只损失自己。
        for (const id of chunk) {
          try {
            const observations = await readTitles([id])
            observations.forEach(foldOne)
          } catch { /* 该 id 的精修标题放弃,基础层标题仍在 */ }
        }
      }
    }
  }
}
