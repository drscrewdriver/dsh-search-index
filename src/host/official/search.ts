/**
 * content-search: official sessionSearch streaming adapter.
 *
 * The official index owns indexing, matching, ranking and completeness. This
 * adapter only translates the panel request (type/archive/date/limit) into the
 * official query and maps hits to the panel shape (adding turn distance via
 * readSurface when available).
 */
import type { LocateRow } from './rows.ts'
import type {
  OfficialSearchDone,
  OfficialSearchField,
  OfficialSearchHighlight,
  OfficialSearchQuery,
  OfficialSessionSearch,
  OfficialSessionSearchHit,
} from './types.ts'

export interface HostContentHit {
  sessionId: string
  title: string
  snippet: string
  seq: number
  type: string
  field: string
  time: number
  updatedAt: number
  highlights: OfficialSearchHighlight[]
  /** Row turn index (enriched from readSurface; absent when not locatable). */
  turn?: number
  /** Turns between the hit's turn and the latest turn (>40 cold, >200 too-cold). */
  turnGap?: number
}

export type ContentType = 'all' | 'user' | 'reply' | 'tool'

export interface TranslateResult {
  query?: OfficialSearchQuery
  error?: string
  code?: string
  /** The request is valid but matches nothing by construction (e.g. empty archive set). */
  empty?: boolean
}

const TYPE_FIELDS: Record<Exclude<ContentType, 'all'>, readonly OfficialSearchField[]> = {
  user: ['prompt'],
  reply: ['response'],
  tool: ['tool-call', 'tool-result'],
}

const DEFAULT_FIELDS: readonly OfficialSearchField[] = ['prompt', 'response']

function recordOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {}
}

function dayBoundaryMs(value: unknown, nextDay = false): number | undefined {
  if (typeof value !== 'string' || value.trim() === '') return undefined
  const parsed = new Date(value.trim() + 'T00:00:00')
  if (Number.isNaN(parsed.getTime())) return undefined
  return nextDay ? parsed.getTime() + 24 * 60 * 60 * 1000 : parsed.getTime()
}

function pickTypes(value: unknown): readonly OfficialSearchField[] {
  const raw = Array.isArray(value) ? value : []
  const kinds = raw.filter((entry): entry is ContentType =>
    entry === 'all' || entry === 'user' || entry === 'reply' || entry === 'tool')
  if (kinds.length === 0) return DEFAULT_FIELDS
  if (kinds.includes('all')) return []
  const fields: OfficialSearchField[] = []
  for (const kind of kinds) {
    if (kind === 'all') continue
    for (const field of TYPE_FIELDS[kind]) if (!fields.includes(field)) fields.push(field)
  }
  return fields
}

/**
 * Translate a panel content-search payload into an official query.
 * Unknown enum values degrade to defaults; missing registry degrades the
 * archive chip to 'all' and reports code 'archive-unavailable'.
 */
export function translateRequest(payload: unknown, archivedIds: readonly string[] | undefined): TranslateResult {
  const record = recordOf(payload)
  const query = typeof record['query'] === 'string' ? record['query'].trim() : ''
  if (query === '') return { error: '缺少 query' }
  const archived: 'active' | 'archived' | 'all'
    = record['archived'] === 'active' ? 'active'
      : record['archived'] === 'archived' ? 'archived'
        : 'all'
  const requestedLimit = typeof record['limit'] === 'number' && Number.isSafeInteger(record['limit'])
    ? record['limit']
    : 20
  const limit = Math.min(Math.max(1, requestedLimit), 100)
  const out: OfficialSearchQuery = { query, limit }
  let code: string | undefined
  if (archived !== 'all') {
    if (archivedIds === undefined) {
      code = 'archive-unavailable'
    } else if (archived === 'active') {
      out.excludeSessionIds = [...archivedIds]
    } else {
      if (archivedIds.length === 0) return { query: out, empty: true, ...(code === undefined ? {} : { code }) }
      out.includeSessionIds = [...archivedIds]
    }
  }
  const fields = pickTypes(record['types'])
  if (fields.length > 0) out.fields = fields
  const fromMs = dayBoundaryMs(record['from'])
  const toMs = record['to'] === undefined ? undefined : dayBoundaryMs(record['to'], true)
  if (fromMs !== undefined || toMs !== undefined) {
    out.createdAt = {
      ...(fromMs === undefined ? {} : { from: fromMs }),
      ...(toMs === undefined ? {} : { toExclusive: toMs }),
    }
  }
  return { query: out, ...(code === undefined ? {} : { code }) }
}

export interface ContentSearchDeps {
  sessionSearch?: OfficialSessionSearch
  archivedIds?: readonly string[]
  /** Per-session surface rows used to enrich turn distances. */
  readSurfaceRows?: (sessionId: string) => Promise<readonly LocateRow[]>
  timeoutMs?: number
}

export interface ContentSearchResult {
  ok: boolean
  items?: HostContentHit[]
  hasMore?: boolean
  complete?: boolean
  progress?: unknown
  error?: string
  code?: string
}

function timeoutSignal(timeoutMs: number): AbortSignal | undefined {
  if (typeof AbortSignal === 'undefined' || typeof AbortSignal.timeout !== 'function') return undefined
  try { return AbortSignal.timeout(timeoutMs) } catch { return undefined }
}

function errorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null) {
    const code = (err as { code?: unknown }).code
    if (typeof code === 'string' && code !== '') return code
  }
  return 'search-error'
}

function mapHit(hit: OfficialSessionSearchHit): HostContentHit {
  const match = (hit.match ?? {}) as Partial<OfficialSessionSearchHit['match']>
  const field = typeof match.field === 'string' ? match.field : ''
  const time = typeof match.time === 'number' && Number.isFinite(match.time) ? match.time : 0
  const highlights = Array.isArray(match.highlights)
    ? match.highlights.filter((span): span is OfficialSearchHighlight =>
      typeof span === 'object' && span !== null
      && typeof (span as OfficialSearchHighlight).start === 'number'
      && typeof (span as OfficialSearchHighlight).end === 'number')
      .map(span => ({ start: span.start, end: span.end }))
    : []
  return {
    sessionId: hit.sessionId,
    title: typeof hit.title === 'string' ? hit.title : '',
    snippet: typeof match.snippet === 'string' ? match.snippet : '',
    seq: typeof match.seq === 'number' && Number.isFinite(match.seq) ? match.seq : -1,
    type: field,
    field,
    time,
    updatedAt: typeof hit.createdAt === 'number' && Number.isFinite(hit.createdAt) ? hit.createdAt : time,
    highlights,
  }
}

/** Fill turn/turnGap on hits whose seq still exists on the current surface. */
export async function enrichTurnGaps(
  items: HostContentHit[],
  readRows: (sessionId: string) => Promise<readonly LocateRow[]>,
): Promise<void> {
  const cache = new Map<string, readonly LocateRow[] | null>()
  for (const item of items) {
    if (!Number.isFinite(item.seq) || item.seq < 0) continue
    if (!cache.has(item.sessionId)) {
      try {
        cache.set(item.sessionId, await readRows(item.sessionId))
      } catch {
        cache.set(item.sessionId, null)
      }
    }
    const rows = cache.get(item.sessionId)
    const row = rows?.find(candidate => candidate.seq === item.seq)
    if (row !== undefined) {
      item.turn = row.turn
      item.turnGap = row.turnGap
    }
  }
}

async function runOfficialSearch(
  sessionSearch: OfficialSessionSearch,
  query: OfficialSearchQuery,
  timeoutMs: number,
): Promise<{ items: HostContentHit[]; done: OfficialSearchDone }> {
  const signal = timeoutSignal(timeoutMs)
  const items: HostContentHit[] = []
  let done: OfficialSearchDone = {}
  if (typeof sessionSearch.stream === 'function') {
    for await (const frame of sessionSearch.stream(query, { signal })) {
      if (frame.type === 'matches') {
        for (const hit of frame.items ?? []) items.push(mapHit(hit))
      } else if (frame.type === 'done') {
        done = { hasMore: frame.hasMore, complete: frame.complete, progress: frame.progress }
      }
    }
    return { items, done }
  }
  if (typeof sessionSearch.search === 'function') {
    const result = await sessionSearch.search(query, { signal })
    for (const hit of result?.items ?? []) items.push(mapHit(hit))
    return {
      items,
      done: {
        ...(result?.hasMore === undefined ? {} : { hasMore: result.hasMore }),
        ...(result?.complete === undefined ? {} : { complete: result.complete }),
        ...(result?.progress === undefined ? {} : { progress: result.progress }),
      },
    }
  }
  throw new Error('sessionSearch 服务不可用')
}

export async function searchContent(payload: unknown, deps: ContentSearchDeps): Promise<ContentSearchResult> {
  if (deps.sessionSearch === undefined) {
    return { ok: false, error: 'sessionSearch 服务不可用', code: 'search-unavailable' }
  }
  const translated = translateRequest(payload, deps.archivedIds)
  if (translated.error !== undefined || translated.query === undefined) {
    return { ok: false, error: translated.error ?? '缺少 query' }
  }
  if (translated.empty === true) {
    return { ok: true, items: [], hasMore: false, complete: true, ...(translated.code === undefined ? {} : { code: translated.code }) }
  }
  try {
    const { items, done } = await runOfficialSearch(deps.sessionSearch, translated.query, deps.timeoutMs ?? 15_000)
    if (deps.readSurfaceRows !== undefined && items.length > 0) {
      await enrichTurnGaps(items, deps.readSurfaceRows)
    }
    return {
      ok: true,
      items,
      ...(done.hasMore === undefined ? {} : { hasMore: done.hasMore }),
      ...(done.complete === undefined ? {} : { complete: done.complete }),
      ...(done.progress === undefined ? {} : { progress: done.progress }),
      ...(translated.code === undefined ? {} : { code: translated.code }),
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), code: errorCode(err) }
  }
}
