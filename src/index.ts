/**
 * dsh-search-index host half (0.4 line): one fenced HTTP route
 * /switch-search/api on top of the official session services.
 *
 * - list-sessions  - title-search corpus from sessionQuery (listSessions +
 *   readTitleSnapshots) with the official archive set.
 * - content-search - session-grouped full-text search from sessionSearch
 *   (stream/search), mapped to the panel shape and optionally enriched with
 *   turn distances from readSurface.
 * - locate-rows    - current surface rows from sessionQuery.readSurface,
 *   used to locate a hit inside the opened conversation.
 *
 * The route is browser-trust fenced exactly like the host /api gateway.
 */
import type { Context } from 'cordis'
import z from '@deepseek-ai/schemastery'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { registerSfindCommand } from './tui-command.ts'
import { DEFAULT_CONFIG, type SwitchSearchConfig } from './config.ts'
import { listSessions } from './host/official/list.ts'
import { searchContent } from './host/official/search.ts'
import { buildLocateRows, type LocateRow } from './host/official/rows.ts'
import { prewarmHits, type WarmIndex } from './host/official/prewarm.ts'
import { resolveHitOriginal } from './host/official/original.ts'
import type {
  OfficialSessionQuery,
  OfficialSessionSearch,
  OfficialWorkspaceRegistry,
} from './host/official/types.ts'

export { DEFAULT_CONFIG, SWITCH_SEARCH_SETTINGS_NAMESPACE } from './config.ts'
export type { SwitchSearchConfig } from './config.ts'
export { buildLocateRows, type LocateRow } from './host/official/rows.ts'
export { prewarmHits, buildTurnIndex } from './host/official/prewarm.ts'
export { resolveHitOriginal } from './host/official/original.ts'
export { extractEventText } from './host/official/text.ts'
export { listSessions } from './host/official/list.ts'
export { searchContent, translateRequest } from './host/official/search.ts'

/** The webServer service face this plugin uses (structural mirror). */
interface SwitchWebServer {
  register(route: {
    kind: 'exact' | 'prefix'
    path: string
    handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>
  }): () => void
}

/** The web runtime service face: bind-derived trusted authorities. */
interface SwitchWebRuntime {
  trustedHosts: readonly string[]
}

declare module 'cordis' {
  interface Context {
    webServer: SwitchWebServer
    /** 0.4 host service name (the older name webRuntime is kept as fallback). */
    webStartup: SwitchWebRuntime
    webRuntime?: SwitchWebRuntime
    sessionQuery?: OfficialSessionQuery
    sessionSearch?: OfficialSessionSearch
    workspaceRegistry?: OfficialWorkspaceRegistry
  }
}

/** Stable plugin name for the cordis row. */
export const name = 'dsh-search-index'

/** Services required before mounting: the web server routes and the trust list. */
export const inject = ['webServer', 'webStartup']

/** Composition-entry schema: what a dsh profile may configure at assembly time. */
export const Config = z.object({
  enabled: z.boolean().default(true).volatile(),
  defaultMode: z.union(['title', 'content']).default('title').volatile(),
  rememberQuery: z.boolean().default(false).volatile(),
})

/** Live reference the loader hands apply for .volatile() config fields. */
interface VolatileRef<T> {
  get(): T
}

function readVolatileValue<T>(value: T | VolatileRef<T> | undefined): T | undefined {
  if (value !== null && typeof value === 'object' && typeof (value as VolatileRef<T>).get === 'function') {
    return (value as VolatileRef<T>).get()
  }
  return value as T | undefined
}

/** Body size bound of one JSON request (defense against unbounded reads). */
const MAX_BODY_BYTES = 16 << 20

/** Normalize a Host-header authority, or undefined when unparsable. */
function parseAuthority(authority: string): URL | undefined {
  try {
    return new URL('http://' + authority)
  } catch {
    return undefined
  }
}

function isLoopbackHostname(hostname: string): boolean {
  if (hostname === 'localhost' || hostname === '[::1]') return true
  const parts = hostname.split('.')
  return parts.length === 4
    && parts[0] === '127'
    && parts.every(part => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

function isTrustedAuthority(hostUrl: URL, trustedHosts: readonly string[]): boolean {
  return trustedHosts.some((entry) => {
    const entryUrl = parseAuthority(entry)
    if (entryUrl === undefined) return false
    const canonical = entryUrl.port === '' ? entryUrl.hostname : entryUrl.host
    return canonical === hostUrl.host
  })
}

/**
 * Browser-trust fence, behaviorally identical to the /api gateway's fence:
 * loopback Host header or a configured trusted authority; cross-site browser
 * markers refuse. DNS-rebinding / cross-site defense, not authentication.
 */
function isTrustedApiRequest(req: IncomingMessage, trustedHosts: readonly string[]): boolean {
  const host = req.headers.host
  if (host === undefined) return false
  const hostUrl = parseAuthority(host)
  if (hostUrl === undefined) return false
  if (!isLoopbackHostname(hostUrl.hostname) && !isTrustedAuthority(hostUrl, trustedHosts)) return false
  const fetchSite = req.headers['sec-fetch-site']
  if (typeof fetchSite === 'string' && fetchSite === 'cross-site') return false
  const origin = req.headers.origin
  if (origin === undefined) return true
  try {
    return new URL(origin).host === hostUrl.host
  } catch {
    return false
  }
}

async function readRawBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buffer.length
    if (total > MAX_BODY_BYTES) throw new Error('request body too large')
    chunks.push(buffer)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const text = await readRawBody(req)
  if (text.trim() === '') return {}
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new Error('malformed JSON body')
  }
}

function writeJson(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body)
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' })
  res.end(text)
}

/**
 * Plugin body: mount the fenced /switch-search/api route on the official
 * sessionQuery/sessionSearch services. Services are read lazily so a host
 * that has not mounted them yet degrades per request instead of failing
 * plugin activation.
 */
export function apply(ctx: Context, entry: Partial<SwitchSearchConfig> = {}): void {
  const current = (): SwitchSearchConfig => {
    const mode = readVolatileValue(entry.defaultMode) ?? DEFAULT_CONFIG.defaultMode
    return {
      enabled: readVolatileValue(entry.enabled) ?? DEFAULT_CONFIG.enabled,
      defaultMode: mode === 'content' ? 'content' : 'title',
      rememberQuery: readVolatileValue(entry.rememberQuery) ?? DEFAULT_CONFIG.rememberQuery,
    }
  }
  const log = (msg: string): void => {
    try {
      const logger = (ctx as unknown as { logger?: { info?: (m: string) => void; warn?: (m: string) => void } }).logger
      logger?.info?.('[switch-search] ' + msg)
    } catch { /* logging must never break the host */ }
  }
  const trustedRuntime: SwitchWebRuntime = ctx.webStartup ?? ctx.webRuntime!
  const trimmedHosts = (): readonly string[] => trustedRuntime.trustedHosts ?? []

  const getQuery = (): OfficialSessionQuery | undefined => ctx.get('sessionQuery') as OfficialSessionQuery | undefined
  const getSearch = (): OfficialSessionSearch | undefined => ctx.get('sessionSearch') as OfficialSessionSearch | undefined
  const archivedIds = (): readonly string[] | undefined => {
    const registry = ctx.get('workspaceRegistry') as OfficialWorkspaceRegistry | undefined
    return Array.isArray(registry?.archivedSessionIds) ? registry.archivedSessionIds : undefined
  }
  const readRows = async (sessionId: string): Promise<readonly LocateRow[]> => {
    const query = getQuery()
    if (query === undefined || typeof query.readSurface !== 'function') return []
    const snapshot = await query.readSurface(sessionId)
    return buildLocateRows(snapshot?.events)
  }
  // Titles are folded from each Session log by the official service; cache them
  // per Session id + updatedAt so each panel open does not re-read every log.
  const titleCache = new Map<string, { updatedAt: number; title: string }>()
  // Compact per-session turn indexes computed by prewarm-hits (seq -> turn only).
  const warmCache = new Map<string, WarmIndex>()
  const runList = () => listSessions({ sessionQuery: getQuery(), archivedIds: archivedIds(), titleCache })
  const runSearch = (payload: unknown) => searchContent(payload, {
    sessionSearch: getSearch(),
    archivedIds: archivedIds(),
  })

  // dsh-tui terminal face: /sfind (title list + content search via the same route logic).
  ;(ctx as unknown as {
    inject?: (deps: string[], cb: (scope: Context) => void) => void
  }).inject?.(['commands'], (scope) => {
    registerSfindCommand(scope, {
      status: async () => {
        const listed = await runList()
        const search = getSearch()
        return {
          ok: listed.ok,
          available: search !== undefined,
          mode: search === undefined ? 'none' : 'official',
          transport: 'official',
          local: { sessions: listed.items.length },
          archivedSessions: archivedIds()?.length ?? 0,
          indexing: false,
          reason: listed.ok ? 'ok' : (listed.error ?? 'sessionQuery 不可用'),
        }
      },
      titles: () => runList(),
      content: async (query: string, limit: number) => {
        const res = await runSearch({ query, limit, types: ['user', 'reply'] })
        return res.ok
          ? { ok: true, items: res.items ?? [], ...(res.code === undefined ? {} : { code: res.code }) }
          : { ok: false, items: [], error: res.error, ...(res.code === undefined ? {} : { code: res.code }) }
      },
    })
  })

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: '/switch-search/api',
    handler: async (req, res) => {
      if (!isTrustedApiRequest(req, trimmedHosts())) {
        writeJson(res, 403, { ok: false, error: 'forbidden' })
        return
      }
      if (req.method !== 'POST') {
        writeJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      const pathname = new URL(req.url ?? '/', 'http://dsh.internal').pathname
      const method = pathname.startsWith('/switch-search/api/')
        ? pathname.slice('/switch-search/api/'.length)
        : undefined
      if (method === undefined || method.includes('/')) {
        writeJson(res, 404, { ok: false, error: 'unknown switch-search API method' })
        return
      }
      try {
        if (current().enabled === false) {
          writeJson(res, 200, { ok: false, error: '子域已关闭（enabled=false）：' + method + ' 未注册' })
          return
        }
        const payload = await readJsonBody(req)
        if (method === 'list-sessions') {
          writeJson(res, 200, await runList())
          return
        }
        if (method === 'content-search') {
          writeJson(res, 200, await runSearch(payload))
          return
        }
        if (method === 'prewarm-hits') {
          writeJson(res, 200, await prewarmHits(payload, { sessionQuery: getQuery(), cache: warmCache }))
          return
        }
        if (method === 'hit-original') {
          writeJson(res, 200, await resolveHitOriginal(payload, { sessionQuery: getQuery() }))
          return
        }
        if (method === 'locate-rows') {
          const record = (typeof payload === 'object' && payload !== null ? payload : {}) as { sessionId?: unknown }
          const sessionId = typeof record.sessionId === 'string' ? record.sessionId : ''
          if (sessionId === '') {
            writeJson(res, 200, { ok: false, error: '缺少 sessionId', rows: [] })
            return
          }
          let rows: readonly LocateRow[] = []
          try {
            rows = await readRows(sessionId)
          } catch (err) {
            log('locate-rows failed: ' + String(err instanceof Error ? err.message : err))
          }
          writeJson(res, 200, { ok: true, rows })
          return
        }
        writeJson(res, 404, { ok: false, error: 'unknown switch-search API method "' + method + '"' })
      } catch (err) {
        writeJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) })
      }
    },
  }), 'dsh-search-index: /switch-search/api route')
}
