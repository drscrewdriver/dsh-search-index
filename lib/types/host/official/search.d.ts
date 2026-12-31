/**
 * content-search: official sessionSearch streaming adapter.
 *
 * The official index owns indexing, matching, ranking and completeness. This
 * adapter only translates the panel request (type/archive/date/limit) into the
 * official query and maps hits to the panel shape (adding turn distance via
 * readSurface when available).
 */
import type { LocateRow } from './rows.ts';
import type { OfficialSearchHighlight, OfficialSearchQuery, OfficialSessionSearch } from './types.ts';
export interface HostContentHit {
    sessionId: string;
    title: string;
    snippet: string;
    seq: number;
    type: string;
    field: string;
    time: number;
    updatedAt: number;
    highlights: OfficialSearchHighlight[];
    /** Row turn index (enriched from readSurface; absent when not locatable). */
    turn?: number;
    /** Turns between the hit's turn and the latest turn (>40 cold, >200 too-cold). */
    turnGap?: number;
}
export type ContentType = 'all' | 'user' | 'reply' | 'tool';
export interface TranslateResult {
    query?: OfficialSearchQuery;
    error?: string;
    code?: string;
    /** The request is valid but matches nothing by construction (e.g. empty archive set). */
    empty?: boolean;
}
/**
 * Translate a panel content-search payload into an official query.
 * Unknown enum values degrade to defaults; missing registry degrades the
 * archive chip to 'all' and reports code 'archive-unavailable'.
 */
export declare function translateRequest(payload: unknown, archivedIds: readonly string[] | undefined): TranslateResult;
export interface ContentSearchDeps {
    sessionSearch?: OfficialSessionSearch;
    archivedIds?: readonly string[];
    /** Per-session surface rows used to enrich turn distances. */
    readSurfaceRows?: (sessionId: string) => Promise<readonly LocateRow[]>;
    timeoutMs?: number;
}
export interface ContentSearchResult {
    ok: boolean;
    items?: HostContentHit[];
    hasMore?: boolean;
    complete?: boolean;
    progress?: unknown;
    error?: string;
    code?: string;
}
/** Fill turn/turnGap on hits whose seq still exists on the current surface. */
export declare function enrichTurnGaps(items: HostContentHit[], readRows: (sessionId: string) => Promise<readonly LocateRow[]>): Promise<void>;
export declare function searchContent(payload: unknown, deps: ContentSearchDeps): Promise<ContentSearchResult>;
//# sourceMappingURL=search.d.ts.map