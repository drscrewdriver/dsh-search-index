/**
 * Pure shared config surface for dsh-search-index (0.4 line).
 *
 * Kept schemastery-free so the browser bundle can import it directly (the
 * host half owns the schemastery schema in src/index.ts).
 */
/** Default mode of the sidebar search panel when it opens. */
export type SwitchSearchDefaultMode = 'title' | 'content';
/** Runtime-adjustable plugin configuration (settings namespace + composition entry). */
export interface SwitchSearchConfig {
    /** Whether the search plugin is active at all. */
    enabled: boolean;
    /** Which search mode the panel opens in by default. */
    defaultMode: SwitchSearchDefaultMode;
    /** Whether to remember the last search scene (query, filters, scroll). */
    rememberQuery?: boolean;
}
/** Defaults when nothing is configured. */
export declare const DEFAULT_CONFIG: Required<SwitchSearchConfig>;
/** The settings namespace the host half registers (kept in lockstep with src/index.ts). */
export declare const SWITCH_SEARCH_SETTINGS_NAMESPACE = "switch-search";
/** Alias kept for callers that used the merged-package name. */
export declare const SWITCH_DEFAULT_CONFIG: Required<SwitchSearchConfig>;
//# sourceMappingURL=config.d.ts.map