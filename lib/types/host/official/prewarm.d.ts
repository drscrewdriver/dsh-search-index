/**
 * prewarm-hits: compact turn index per hit session, computed lazily after
 * content search returns so the panel can classify cold / frozen hits without
 * putting a full-surface read back on the search hot path.
 *
 * The index stores only seq -> turn for the current surface (no message text),
 * so caching many sessions stays small. A seq absent from the current surface
 * is reported as onSurface=false (the raw event was replaced/compacted).
 */
import type { OfficialSessionQuery, OfficialSurfaceEvent } from './types.ts';
export interface HitRef {
    sessionId: string;
    seq: number;
}
export interface HitTurnInfo {
    sessionId: string;
    seq: number;
    /** Present when the session surface was read successfully. */
    onSurface?: boolean;
    turn?: number;
    turnGap?: number;
}
export interface WarmIndex {
    at: number;
    latestTurn: number;
    turns: Map<number, number>;
}
export interface PrewarmDeps {
    sessionQuery?: OfficialSessionQuery;
    /** Process-local cache keyed by session id; reused across calls. */
    cache?: Map<string, WarmIndex>;
    now?: () => number;
    ttlMs?: number;
    maxSessions?: number;
}
export interface PrewarmResult {
    ok: boolean;
    items?: HitTurnInfo[];
    error?: string;
    code?: string;
}
/** TTL of one session's turn index (new turns shift turnGap). */
export declare const WARM_TTL_MS = 30000;
export declare const WARM_MAX_SESSIONS = 32;
/** Hard bound on one prewarm request so a malformed caller cannot fan out reads. */
export declare const WARM_MAX_HITS = 200;
export declare const WARM_MAX_UNIQUE_SESSIONS = 16;
/** Build seq -> turn from surface events (same turn math as buildLocateRows). */
export declare function buildTurnIndex(events: readonly OfficialSurfaceEvent[] | undefined): {
    latestTurn: number;
    turns: Map<number, number>;
};
export declare function prewarmHits(payload: unknown, deps: PrewarmDeps): Promise<PrewarmResult>;
//# sourceMappingURL=prewarm.d.ts.map