/**
 * hit-original: on-demand read for a frozen hit (a seq that is no longer on
 * the current surface because its event was compacted or rewritten). Returns
 * the original raw event text plus the final surface replacement seq so the
 * panel can show the original and offer a jump to the replacement row.
 *
 * Never called on the search hot path: the client asks only after a click.
 */
import { extractEventText } from './text.ts'
import type { OfficialEventTrace, OfficialEventWindow, OfficialSessionQuery } from './types.ts'

export interface HitOriginal {
  sessionId: string
  seq: number
  type: string
  /** Original user-visible text of the raw event (may be empty for structural events). */
  text: string
  /** True when the raw event itself is still on the current surface. */
  onSurface: boolean
  /** Final replacement event seq on the current surface (when traceable). */
  replacedBy?: number
}

export interface HitOriginalResult {
  ok: boolean
  item?: HitOriginal
  error?: string
  code?: string
}

export interface OriginalDeps {
  sessionQuery?: OfficialSessionQuery
}

export function parseHitRef(payload: unknown): { sessionId: string; seq: number } | undefined {
  if (typeof payload !== 'object' || payload === null) return undefined
  const record = payload as { sessionId?: unknown; seq?: unknown }
  if (typeof record.sessionId !== 'string' || record.sessionId === '') return undefined
  if (typeof record.seq !== 'number' || !Number.isFinite(record.seq)) return undefined
  return { sessionId: record.sessionId, seq: record.seq }
}

function finalReplacement(trace: OfficialEventTrace | undefined, self: number): number | undefined {
  const chain = Array.isArray(trace?.replacementChain) ? trace.replacementChain : []
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    const seq = chain[i]
    if (typeof seq === 'number' && Number.isFinite(seq) && seq !== self) return seq
  }
  const direct = trace?.replacedBy
  if (typeof direct === 'number' && Number.isFinite(direct) && direct !== self) return direct
  return undefined
}

/** Resolve one frozen hit's original text and final surface replacement. */
export async function resolveHitOriginal(payload: unknown, deps: OriginalDeps): Promise<HitOriginalResult> {
  const query = deps.sessionQuery
  if (query === undefined || typeof query.readEvent !== 'function' || typeof query.traceEvent !== 'function') {
    return { ok: false, error: 'sessionQuery 读面不可用', code: 'query-unavailable' }
  }
  const ref = parseHitRef(payload)
  if (ref === undefined) return { ok: false, error: '缺少 sessionId/seq', code: 'invalid-input' }
  try {
    const [window, trace] = await Promise.all([
      query.readEvent({ sessionId: ref.sessionId, seq: ref.seq }),
      query.traceEvent({ sessionId: ref.sessionId, seq: ref.seq }),
    ]) as [OfficialEventWindow | undefined, OfficialEventTrace | undefined]
    const target = window?.target
    if (target === undefined || target === null) {
      return { ok: false, error: '事件不存在', code: 'event-missing' }
    }
    const replacedBy = finalReplacement(trace, ref.seq)
    const onSurface = trace?.target?.surface === undefined ? true : trace.target.surface === 'current'
    return {
      ok: true,
      item: {
        sessionId: ref.sessionId,
        seq: ref.seq,
        type: typeof target.type === 'string' ? target.type : String(target.type ?? ''),
        text: extractEventText(target),
        onSurface,
        ...(replacedBy === undefined ? {} : { replacedBy }),
      },
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), code: 'read-failed' }
  }
}
