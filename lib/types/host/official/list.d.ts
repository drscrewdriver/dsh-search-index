/**
 * list-sessions: the title-search corpus from the official sessionQuery
 * service (listSessions + readTitleSnapshots) with the official archive set.
 */
import type { OfficialSessionQuery } from './types.ts';
export interface HostSessionItem {
    sessionId: string;
    title: string;
    cwd: string;
    updatedAt: number;
    archived: boolean;
}
export interface TitleCacheEntry {
    updatedAt: number;
    title: string;
}
export interface ListSessionsDeps {
    sessionQuery?: OfficialSessionQuery;
    archivedIds?: readonly string[];
    /** Process-local title cache; entries refresh when a Session's updatedAt changes. */
    titleCache?: Map<string, TitleCacheEntry>;
}
export interface ListSessionsResult {
    ok: boolean;
    items: HostSessionItem[];
    error?: string;
}
export declare function listSessions(deps: ListSessionsDeps): Promise<ListSessionsResult>;
//# sourceMappingURL=list.d.ts.map