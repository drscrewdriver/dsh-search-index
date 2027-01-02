/**
 * Structural mirrors of the official 0.4 session services (sessionQuery,
 * sessionSearch). The plugin never value-imports host packages, so these
 * interfaces declare only the members this adapter consumes.
 */
export type OfficialSearchField = 'title' | 'prompt' | 'response' | 'thinking' | 'tool-call' | 'tool-result';
export interface OfficialSearchHighlight {
    start: number;
    end: number;
}
export interface OfficialSearchMatch {
    field: OfficialSearchField | string;
    seq: number | null;
    time: number;
    snippet: string;
    highlights?: OfficialSearchHighlight[];
}
export interface OfficialSessionSearchHit {
    sessionId: string;
    title?: string;
    cwd?: string;
    createdAt?: number;
    parentSession?: string;
    match: OfficialSearchMatch;
}
export interface OfficialSearchProgress {
    state?: string;
    counts?: unknown;
}
export interface OfficialSearchQuery {
    query: string;
    scope?: {
        kind: 'global';
    } | {
        kind: 'workspace';
        paths: readonly string[];
    };
    requireCwd?: string;
    fields?: readonly OfficialSearchField[];
    includeSessionIds?: readonly string[];
    excludeSessionIds?: readonly string[];
    origins?: readonly string[];
    parentSessions?: readonly string[];
    createdAt?: {
        from?: number;
        toExclusive?: number;
    };
    eventTime?: {
        from?: number;
        toExclusive?: number;
    };
    eventSeq?: readonly number[];
    limit?: number;
}
export interface OfficialSearchDone {
    hasMore?: boolean;
    complete?: boolean;
    progress?: OfficialSearchProgress;
}
export type OfficialSearchFrame = {
    type: 'matches';
    items?: readonly OfficialSessionSearchHit[];
} | ({
    type: 'done';
} & OfficialSearchDone);
export interface OfficialSessionSearch {
    capabilities?(): {
        enabled?: boolean;
        indexedFields?: readonly string[];
        maxLimit?: number;
    };
    stream?(query: OfficialSearchQuery, options?: {
        signal?: AbortSignal;
        preferContentExcerpt?: boolean;
        continuation?: unknown;
    }): AsyncIterable<OfficialSearchFrame>;
    search?(query: OfficialSearchQuery, options?: {
        signal?: AbortSignal;
        preferContentExcerpt?: boolean;
        continuation?: unknown;
    }): Promise<({
        items?: readonly OfficialSessionSearchHit[];
    } & OfficialSearchDone) | undefined>;
    searchSession?(within: {
        sessionId: string;
        query: string;
        fields?: readonly OfficialSearchField[];
        limit?: number;
    }, options?: {
        signal?: AbortSignal;
    }): Promise<({
        items?: readonly OfficialSearchMatch[];
    } & OfficialSearchDone) | undefined>;
}
export interface OfficialSessionHeader {
    id: string;
    version?: number;
    createdAt?: number;
    updatedAt?: number;
    cwd?: string;
    parentSession?: string;
}
export interface OfficialSessionRecord {
    header: OfficialSessionHeader;
    live?: boolean;
    persisted?: boolean;
}
export interface OfficialTitleObservation {
    status: 'fulfilled' | 'rejected';
    value?: {
        session?: {
            id?: string;
        };
        title?: {
            title?: string;
        };
    };
    reason?: unknown;
}
export interface OfficialSurfaceEvent {
    seq: number;
    type: string;
    time?: number;
    data?: unknown;
}
export interface OfficialSurfaceSnapshot {
    session?: unknown;
    inheritedEventCount?: number;
    capturedThroughSeq?: number;
    events?: readonly OfficialSurfaceEvent[];
}
export interface OfficialSessionQuery {
    listSessions?(signal?: AbortSignal): Promise<readonly OfficialSessionRecord[]>;
    readSession?(sessionId: string): Promise<unknown>;
    readTitleSnapshots?(sessionIds: readonly string[], signal?: AbortSignal): Promise<readonly OfficialTitleObservation[]>;
    readSurface?(sessionId: string): Promise<OfficialSurfaceSnapshot | undefined>;
    readEvent?(request: {
        sessionId: string;
        seq: number;
        before?: number;
        after?: number;
    }): Promise<OfficialEventWindow | undefined>;
    traceEvent?(request: {
        sessionId: string;
        seq: number;
    }): Promise<OfficialEventTrace | undefined>;
}
/** Structural mirror of SessionEventTrace (only the fields this adapter reads). */
export interface OfficialEventTraceTarget {
    seq?: number;
    type?: string;
    surface?: 'current' | 'shadowed' | 'log-only';
}
export interface OfficialEventTrace {
    target?: OfficialEventTraceTarget;
    replacedBy?: number;
    replacementChain?: readonly number[];
}
/** Structural mirror of SessionEventWindow.target (raw event including data). */
export interface OfficialEventWindow {
    target?: OfficialSurfaceEvent;
}
export interface OfficialWorkspaceRegistry {
    readonly archivedSessionIds?: readonly string[];
}
//# sourceMappingURL=types.d.ts.map