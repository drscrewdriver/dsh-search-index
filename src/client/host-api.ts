/**
 * Client-side helpers and structural mirrors shared by the search panel.
 * Everything talks to the host through the fenced /switch-search/api route;
 * no official package is value-imported.
 */
import { translate } from './locales.ts'

const errText = (key: 'err.requestFailed' | 'err.timeout'): string => translate(undefined, key)

/**
 * Fetch timeout for one host call. Content search and title listing wait on the
 * official services (index slices / Session title folds), which can legitimately
 * take several seconds on a large corpus; the old 10s ceiling aborted those
 * requests before the host could answer. Kept above the host's own 15s search
 * budget so an official timeout is reported as an official error, not a
 * client-side abort.
 */
const FETCH_TIMEOUT = 30_000

interface HostEnvelope<T> {
  ok?: boolean
  items?: T[]
  rows?: unknown
  error?: string
  code?: string
  detail?: string
  hasMore?: boolean
  complete?: boolean
  progress?: unknown
}

export type HostResult<T> =
  | { ok: true; items: T[]; code?: string; hasMore?: boolean; complete?: boolean; progress?: unknown }
  | { ok: false; items: T[]; error: string; code?: string; detail?: string }

/** POST a JSON body to a fenced switch-search API method (items shape). */
export function callHost<T>(method: string, body: unknown): Promise<HostResult<T>> {
  const controller = typeof AbortController === 'undefined' ? undefined : new AbortController()
  const timer = controller !== undefined && typeof setTimeout === 'function'
    ? setTimeout(() => { controller.abort() }, FETCH_TIMEOUT)
    : undefined
  return fetch('/switch-search/api/' + method, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: controller?.signal,
  })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP ' + res.status))))
    .then((data: unknown): HostResult<T> => {
      const record = (typeof data === 'object' && data !== null ? data : {}) as HostEnvelope<T>
      if (record.ok === true && Array.isArray(record.items)) {
        return {
          ok: true,
          items: record.items,
          ...(typeof record.code === 'string' ? { code: record.code } : {}),
          ...(typeof record.hasMore === 'boolean' ? { hasMore: record.hasMore } : {}),
          ...(typeof record.complete === 'boolean' ? { complete: record.complete } : {}),
          ...(record.progress === undefined ? {} : { progress: record.progress }),
        }
      }
      return {
        ok: false,
        items: [],
        error: record.error ?? errText('err.requestFailed'),
        ...(typeof record.code === 'string' ? { code: record.code } : {}),
        ...(typeof record.detail === 'string' ? { detail: record.detail } : {}),
      }
    })
    .catch((err: unknown): HostResult<T> => ({
      ok: false,
      items: [],
      error: err instanceof DOMException && err.name === 'AbortError' ? errText('err.timeout') : String(err instanceof Error ? err.message : err),
    }))
    .finally(() => {
      if (timer !== undefined) clearTimeout(timer)
    })
}

/** POST a body to a fenced switch-search API method, returning the whole record. */
export function callHostAny<T>(method: string, body: unknown, timeout = FETCH_TIMEOUT): Promise<Partial<T> & { ok: boolean; error?: string }> {
  const controller = typeof AbortController === 'undefined' ? undefined : new AbortController()
  const timer = typeof setTimeout === 'function'
    ? setTimeout(() => { controller?.abort() }, timeout)
    : undefined
  return fetch('/switch-search/api/' + method, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    signal: controller?.signal,
  })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP ' + res.status))))
    .catch((err: unknown) => ({
      ok: false,
      error: err instanceof DOMException && err.name === 'AbortError' ? errText('err.timeout') : String(err instanceof Error ? err.message : err),
    }))
    .finally(() => {
      if (timer !== undefined) clearTimeout(timer)
    })
}

/** One session listed for the title-search corpus. */
export interface HostSessionItem {
  sessionId: string
  title: string
  cwd: string
  updatedAt: number
  archived?: boolean
}

/** One highlight span (UTF-16 offsets inside the snippet). */
export interface HostHighlight {
  start: number
  end: number
}

/** One content-search hit from the official sessionSearch adapter. */
export interface HostContentHit {
  sessionId: string
  title: string
  snippet: string
  seq: number
  /** Official match field (prompt / response / tool-call / tool-result / title). */
  type: string
  field?: string
  time: number
  updatedAt: number
  highlights?: HostHighlight[]
  /** Row turn index (enriched from readSurface; undefined when unknown). */
  turn?: number
  /** Turns between the hit and the latest turn (>40 cold, >200 too-cold). */
  turnGap?: number
  /** False when the raw hit seq is not on the current surface (compacted/replaced). */
  onSurface?: boolean
}

/** One prewarm-hits result for a hit (turn index computed off the search hot path). */
export interface HostHitWarm {
  sessionId: string
  seq: number
  onSurface?: boolean
  turn?: number
  turnGap?: number
}

/** One locatable row of the current conversation surface. */
/** Original text + replacement pointer for one frozen hit (on-demand read). */
export interface HostHitOriginal {
  sessionId: string
  seq: number
  type: string
  text: string
  onSurface: boolean
  replacedBy?: number
}

/** Fetch the raw (possibly shadowed) event text and its final surface replacement. */
export async function fetchHitOriginal(sessionId: string, seq: number): Promise<{ ok: boolean; item?: HostHitOriginal; error?: string }> {
  try {
    const res = await callHostAny<{ item?: HostHitOriginal }>('hit-original', { sessionId, seq })
    if (res.ok === true && res.item !== undefined) return { ok: true, item: res.item }
    return { ok: false, error: res.error ?? '' }
  } catch (err) {
    return { ok: false, error: String(err instanceof Error ? err.message : err) }
  }
}

export interface HostLocateRow {
  seq: number
  type?: string
  text?: string
  turn?: number
  turnGap?: number
}

/** Fetch current-surface rows for hit location (host locate-rows op). */
export async function fetchLocateRows(sessionId: string): Promise<HostLocateRow[]> {
  const res = await callHostAny<{ rows?: HostLocateRow[] }>('locate-rows', { sessionId })
  if (res.ok !== true || !Array.isArray(res.rows)) return []
  return res.rows
}

/**
 * Ask the host to prewarm turn indexes for content-search hits. Runs off the
 * search hot path; failures return an empty map and hits stay `unknown`.
 */
export async function prewarmHits(hits: readonly { sessionId: string; seq: number }[]): Promise<Map<string, HostHitWarm>> {
  const out = new Map<string, HostHitWarm>()
  if (hits.length === 0) return out
  try {
    const res = await callHostAny<{ items?: HostHitWarm[] }>('prewarm-hits', { hits }, FETCH_TIMEOUT)
    if (res.ok !== true || !Array.isArray(res.items)) return out
    for (const item of res.items) {
      if (typeof item.sessionId !== 'string' || typeof item.seq !== 'number') continue
      out.set(item.sessionId + ':' + item.seq, item)
    }
  } catch { /* prewarm is best-effort */ }
  return out
}

/** The client sessions service face (legacy fallback of openSessionThrough). */
export interface SwitchSessionsService {
  open(id: string): void
}

/** The client ui-workspace face (0.1.7+: openSession). */
export interface SwitchUiWorkspaceService {
  openSession(target: string): void
}

/** Open a session from a search hit through whichever face the host offers. */
export function openSessionThrough(get: (name: string) => unknown, sessionId: string): void {
  const uiWorkspace = get('uiWorkspace') as SwitchUiWorkspaceService | undefined
  if (uiWorkspace !== undefined && typeof uiWorkspace.openSession === 'function') {
    uiWorkspace.openSession(sessionId)
    return
  }
  const sessions = get('sessions') as SwitchSessionsService | undefined
  if (sessions !== undefined && typeof sessions.open === 'function') sessions.open(sessionId)
}
