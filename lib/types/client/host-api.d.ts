export type HostResult<T> = {
    ok: true;
    items: T[];
    code?: string;
    hasMore?: boolean;
    complete?: boolean;
    progress?: unknown;
} | {
    ok: false;
    items: T[];
    error: string;
    code?: string;
    detail?: string;
};
/** POST a JSON body to a fenced switch-search API method (items shape). */
export declare function callHost<T>(method: string, body: unknown): Promise<HostResult<T>>;
/** POST a body to a fenced switch-search API method, returning the whole record. */
export declare function callHostAny<T>(method: string, body: unknown, timeout?: number): Promise<Partial<T> & {
    ok: boolean;
    error?: string;
}>;
/** One session listed for the title-search corpus. */
export interface HostSessionItem {
    sessionId: string;
    title: string;
    cwd: string;
    updatedAt: number;
    archived?: boolean;
}
/** One highlight span (UTF-16 offsets inside the snippet). */
export interface HostHighlight {
    start: number;
    end: number;
}
/** One content-search hit from the official sessionSearch adapter. */
export interface HostContentHit {
    sessionId: string;
    title: string;
    snippet: string;
    seq: number;
    /** Official match field (prompt / response / tool-call / tool-result / title). */
    type: string;
    field?: string;
    time: number;
    updatedAt: number;
    highlights?: HostHighlight[];
    /** Row turn index (enriched from readSurface; undefined when unknown). */
    turn?: number;
    /** Turns between the hit and the latest turn (>40 cold, >200 too-cold). */
    turnGap?: number;
    /** False when the raw hit seq is not on the current surface (compacted/replaced). */
    onSurface?: boolean;
}
/** One prewarm-hits result for a hit (turn index computed off the search hot path). */
export interface HostHitWarm {
    sessionId: string;
    seq: number;
    onSurface?: boolean;
    turn?: number;
    turnGap?: number;
}
/** One locatable row of the current conversation surface. */
/** Original text + replacement pointer for one frozen hit (on-demand read). */
export interface HostHitOriginal {
    sessionId: string;
    seq: number;
    type: string;
    text: string;
    onSurface: boolean;
    replacedBy?: number;
}
/** Fetch the raw (possibly shadowed) event text and its final surface replacement. */
export declare function fetchHitOriginal(sessionId: string, seq: number): Promise<{
    ok: boolean;
    item?: HostHitOriginal;
    error?: string;
}>;
export interface HostLocateRow {
    seq: number;
    type?: string;
    text?: string;
    turn?: number;
    turnGap?: number;
}
/** Fetch current-surface rows for hit location (host locate-rows op). */
export declare function fetchLocateRows(sessionId: string): Promise<HostLocateRow[]>;
/**
 * Ask the host to prewarm turn indexes for content-search hits. Runs off the
 * search hot path; failures return an empty map and hits stay `unknown`.
 */
export declare function prewarmHits(hits: readonly {
    sessionId: string;
    seq: number;
}[]): Promise<Map<string, HostHitWarm>>;
/** The client sessions service face (legacy fallback of openSessionThrough). */
export interface SwitchSessionsService {
    open(id: string): void;
}
/** The client ui-workspace face (0.1.7+: openSession). */
export interface SwitchUiWorkspaceService {
    openSession(target: string): void;
}
/** Open a session from a search hit through whichever face the host offers. */
export declare function openSessionThrough(get: (name: string) => unknown, sessionId: string): void;
//# sourceMappingURL=host-api.d.ts.map