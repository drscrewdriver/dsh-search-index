/**
 * prewarm-hits: compact turn index per hit session, computed lazily after
 * content search returns so the panel can classify cold / frozen hits without
 * putting a full-surface read back on the search hot path.
 *
 * The index stores only seq -> turn for the current surface (no message text),
 * so caching many sessions stays small. A seq absent from the current surface
 * is reported as onSurface=false (the raw event was replaced/compacted).
 */
import type { OfficialSessionQuery, OfficialSurfaceEvent } from './types.ts'

export interface HitRef {
  sessionId: string
  seq: number
}

export interface HitTurnInfo {
  sessionId: string
  seq: number
  /** Present when the session surface was read successfully. */
  onSurface?: boolean
  turn?: number
  turnGap?: number
}

export interface WarmIndex {
  at: number
  latestTurn: number
  turns: Map<number, number>
}

export interface PrewarmDeps {
  sessionQuery?: OfficialSessionQuery
  /** Process-local cache keyed by session id; reused across calls. */
  cache?: Map<string, WarmIndex>
  now?: () => number
  ttlMs?: number
  maxSessions?: number
}

export interface PrewarmResult {
  ok: boolean
  items?: HitTurnInfo[]
  error?: string
  code?: string
}

/** TTL of one session's turn index (new turns shift turnGap). */
export const WARM_TTL_MS = 30_000
export const WARM_MAX_SESSIONS = 32
/** Hard bound on one prewarm request so a malformed caller cannot fan out reads. */
export const WARM_MAX_HITS = 200
export const WARM_MAX_UNIQUE_SESSIONS = 16

/** Build seq -> turn from surface events (same turn math as buildLocateRows). */
export function buildTurnIndex(events: readonly OfficialSurfaceEvent[] | undefined): { latestTurn: number; turns: Map<number, number> } {
  const turns = new Map<number, number>()
  if (!Array.isArray(events) || events.length === 0) return { latestTurn: 0, turns }
  let turnStarts = 0
  for (const event of events) {
    if (typeof event === 'object' && event !== null && event.type === 'turn/start') turnStarts += 1
  }
  const latestTurn = Math.max(0, turnStarts - 1)
  let currentTurn = -1
  for (const event of events) {
    if (typeof event !== 'object' || event === null) continue
    if (typeof event.seq !== 'number' || typeof event.type !== 'string') continue
    if (event.type === 'turn/start') currentTurn += 1
    turns.set(event.seq, Math.max(0, currentTurn))
  }
  return { latestTurn, turns }
}

function parseHits(payload: unknown): HitRef[] | undefined {
  const record = typeof payload === 'object' && payload !== null ? payload as { hits?: unknown } : {}
  if (!Array.isArray(record.hits)) return undefined
  const out: HitRef[] = []
  for (const entry of record.hits) {
    if (out.length >= WARM_MAX_HITS) break
    if (typeof entry !== 'object' || entry === null) continue
    const hit = entry as { sessionId?: unknown; seq?: unknown }
    if (typeof hit.sessionId !== 'string' || hit.sessionId === '') continue
    if (typeof hit.seq !== 'number' || !Number.isFinite(hit.seq)) continue
    out.push({ sessionId: hit.sessionId, seq: hit.seq })
  }
  return out
}

async function mapWithConcurrency<T, R>(items: readonly T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  const runners = Array.from({ length: Math.min(Math.max(1, limit), items.length) }, async () => {
    for (;;) {
      const index = next
      next += 1
      if (index >= items.length) return
      results[index] = await work(items[index])
    }
  })
  await Promise.all(runners)
  return results
}

export async function prewarmHits(payload: unknown, deps: PrewarmDeps): Promise<PrewarmResult> {
  const query = deps.sessionQuery
  if (query === undefined || typeof query.readSurface !== 'function') {
    return { ok: false, error: 'sessionQuery 服务不可用', code: 'query-unavailable' }
  }
  const hits = parseHits(payload)
  if (hits === undefined) return { ok: false, error: '缺少 hits' }
  if (hits.length === 0) return { ok: true, items: [] }
  const cache = deps.cache ?? new Map<string, WarmIndex>()
  const now = deps.now ?? (() => Date.now())
  const ttlMs = deps.ttlMs ?? WARM_TTL_MS
  const maxSessions = deps.maxSessions ?? WARM_MAX_SESSIONS
  const at = now()
  const unique: string[] = []
  const seen = new Set<string>()
  for (const hit of hits) {
    if (seen.has(hit.sessionId)) continue
    seen.add(hit.sessionId)
    if (unique.length >= WARM_MAX_UNIQUE_SESSIONS) break
    unique.push(hit.sessionId)
  }
  const indexes = new Map<string, WarmIndex | undefined>()
  await mapWithConcurrency(unique, 2, async (sessionId) => {
    const cached = cache.get(sessionId)
    if (cached !== undefined && at - cached.at < ttlMs) {
      indexes.set(sessionId, cached)
      return
    }
    try {
      const snapshot = await query.readSurface!(sessionId)
      const { latestTurn, turns } = buildTurnIndex(snapshot?.events)
      const entry: WarmIndex = { at, latestTurn, turns }
      cache.set(sessionId, entry)
      while (cache.size > maxSessions) {
        const oldest = cache.keys().next().value
        if (oldest === undefined) break
        cache.delete(oldest)
      }
      indexes.set(sessionId, entry)
    } catch {
      indexes.set(sessionId, undefined)
    }
  })
  const items: HitTurnInfo[] = hits.map((hit) => {
    if (!indexes.has(hit.sessionId)) return { sessionId: hit.sessionId, seq: hit.seq }
    const index = indexes.get(hit.sessionId)
    if (index === undefined) return { sessionId: hit.sessionId, seq: hit.seq }
    const turn = index.turns.get(hit.seq)
    if (turn === undefined) return { sessionId: hit.sessionId, seq: hit.seq, onSurface: false }
    return {
      sessionId: hit.sessionId,
      seq: hit.seq,
      onSurface: true,
      turn,
      turnGap: Math.max(0, index.latestTurn - turn),
    }
  })
  return { ok: true, items }
}
