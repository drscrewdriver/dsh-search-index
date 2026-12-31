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
export interface ListSessionsDeps {
    sessionQuery?: OfficialSessionQuery;
    archivedIds?: readonly string[];
}
export interface ListSessionsResult {
    ok: boolean;
    items: HostSessionItem[];
    error?: string;
}
export declare function listSessions(deps: ListSessionsDeps): Promise<ListSessionsResult>;
//# sourceMappingURL=list.d.ts.map