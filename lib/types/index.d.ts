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
import type { Context } from 'cordis';
import z from '@deepseek-ai/schemastery';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { type SwitchSearchConfig } from './config.ts';
import type { OfficialSessionQuery, OfficialSessionSearch, OfficialWorkspaceRegistry } from './host/official/types.ts';
export { DEFAULT_CONFIG, SWITCH_SEARCH_SETTINGS_NAMESPACE } from './config.ts';
export type { SwitchSearchConfig } from './config.ts';
export { buildLocateRows, type LocateRow } from './host/official/rows.ts';
export { prewarmHits, buildTurnIndex } from './host/official/prewarm.ts';
export { resolveHitOriginal } from './host/official/original.ts';
export { extractEventText } from './host/official/text.ts';
export { listSessions } from './host/official/list.ts';
export { searchContent, translateRequest } from './host/official/search.ts';
/** The webServer service face this plugin uses (structural mirror). */
interface SwitchWebServer {
    register(route: {
        kind: 'exact' | 'prefix';
        path: string;
        handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>;
    }): () => void;
}
/** The web runtime service face: bind-derived trusted authorities. */
interface SwitchWebRuntime {
    trustedHosts: readonly string[];
}
declare module 'cordis' {
    interface Context {
        webServer: SwitchWebServer;
        /** 0.4 host service name (the older name webRuntime is kept as fallback). */
        webStartup: SwitchWebRuntime;
        webRuntime?: SwitchWebRuntime;
        sessionQuery?: OfficialSessionQuery;
        sessionSearch?: OfficialSessionSearch;
        workspaceRegistry?: OfficialWorkspaceRegistry;
    }
}
/** Stable plugin name for the cordis row. */
export declare const name = "dsh-search-index";
/** Services required before mounting: the web server routes and the trust list. */
export declare const inject: string[];
/** Composition-entry schema: what a dsh profile may configure at assembly time. */
export declare const Config: z<Schemastery.ObjectS<NoInfer<{
    enabled: z<boolean, boolean, "volatile-defined">;
    defaultMode: z<"title" | "content", "title" | "content", "volatile-defined">;
    rememberQuery: z<boolean, boolean, "volatile-defined">;
}>>, Schemastery.ObjectT<NoInfer<{
    enabled: z<boolean, boolean, "volatile-defined">;
    defaultMode: z<"title" | "content", "title" | "content", "volatile-defined">;
    rememberQuery: z<boolean, boolean, "volatile-defined">;
}>>, "plain">;
/**
 * Plugin body: mount the fenced /switch-search/api route on the official
 * sessionQuery/sessionSearch services. Services are read lazily so a host
 * that has not mounted them yet degrades per request instead of failing
 * plugin activation.
 */
export declare function apply(ctx: Context, entry?: Partial<SwitchSearchConfig>): void;
//# sourceMappingURL=index.d.ts.map