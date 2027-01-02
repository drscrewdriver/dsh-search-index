/**
 * list-sessions: the title-search corpus from the official sessionQuery
 * service (listSessions + readTitleSnapshots) with the official archive set.
 */
import type { OfficialSessionQuery } from './types.ts'

export interface HostSessionItem {
  sessionId: string
  title: string
  cwd: string
  updatedAt: number
  archived: boolean
}

export interface TitleCacheEntry {
  updatedAt: number
  title: string
}

export interface ListSessionsDeps {
  sessionQuery?: OfficialSessionQuery
  archivedIds?: readonly string[]
  /** Process-local title cache; entries refresh when a Session's updatedAt changes. */
  titleCache?: Map<string, TitleCacheEntry>
}

export interface ListSessionsResult {
  ok: boolean
  items: HostSessionItem[]
  error?: string
}

export async function listSessions(deps: ListSessionsDeps): Promise<ListSessionsResult> {
  const sessionQuery = deps.sessionQuery
  if (sessionQuery === undefined || typeof sessionQuery.listSessions !== 'function') {
    return { ok: false, items: [], error: 'sessionQuery 服务不可用' }
  }
  try {
    const records = await sessionQuery.listSessions()
    const archived = new Set(deps.archivedIds ?? [])
    const cache = deps.titleCache
    const titles = new Map<string, string>()
    const stale: Array<{ id: string; updatedAt: number }> = []
    const updatedAtOf = new Map<string, number>()
    for (const record of records) {
      const id = record.header.id
      const updatedAt = record.header.updatedAt ?? record.header.createdAt ?? 0
      updatedAtOf.set(id, updatedAt)
      const cached = cache?.get(id)
      if (cached !== undefined && cached.updatedAt === updatedAt) {
        if (cached.title !== '') titles.set(id, cached.title)
      } else {
        stale.push({ id, updatedAt })
      }
    }
    if (typeof sessionQuery.readTitleSnapshots === 'function' && stale.length > 0) {
      try {
        const observations = await sessionQuery.readTitleSnapshots(stale.map(entry => entry.id))
        for (const obs of observations) {
          if (obs.status !== 'fulfilled') continue
          const id = obs.value?.session?.id
          const title = obs.value?.title?.title
          if (typeof id !== 'string' || typeof title !== 'string' || title.trim() === '') continue
          titles.set(id, title)
          const updatedAt = updatedAtOf.get(id)
          if (cache !== undefined && updatedAt !== undefined) cache.set(id, { updatedAt, title })
        }
      } catch {
        // titles are optional metadata; an unreadable title surface degrades to ''
      }
    }
    return {
      ok: true,
      items: records.map(record => ({
        sessionId: record.header.id,
        title: titles.get(record.header.id) ?? '',
        cwd: record.header.cwd ?? '',
        updatedAt: record.header.updatedAt ?? record.header.createdAt ?? 0,
        archived: archived.has(record.header.id),
      })),
    }
  } catch (err) {
    return { ok: false, items: [], error: err instanceof Error ? err.message : String(err) }
  }
}
