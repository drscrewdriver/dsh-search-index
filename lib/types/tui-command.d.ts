/**
 * tui-command.ts - /sfind: the dsh-tui terminal face of session search.
 *
 * Reuses the same data as the panel: titles come from sessionQuery
 * (listSessions through the host route) and content hits from official
 * sessionSearch. No query logic lives here.
 *
 * Contract: single line <=100, total <=40 lines, no ANSI, --json single line.
 */
import type { Context } from 'cordis';
export type CommandKind = 'success' | 'error';
export interface CommandResult {
    kind: CommandKind;
    text: string;
}
export interface SessionHead {
    sessionId: string;
    title?: string;
    cwd?: string;
    updatedAt?: number;
}
export interface ContentHit {
    sessionId?: string;
    title?: string;
    snippet?: string;
    excerpt?: string;
    hits?: Array<{
        snippet?: string;
        excerpt?: string;
        text?: string;
    }>;
    [key: string]: unknown;
}
export interface SfindCommandDeps {
    status(): Promise<unknown>;
    titles(): Promise<{
        ok: boolean;
        items?: unknown[];
        error?: string;
    }>;
    content(query: string, limit: number): Promise<{
        ok: boolean;
        items?: unknown[];
        error?: string;
        code?: string;
    }>;
}
export declare function clip(text: string, width?: number): string;
export declare function renderLines(lines: string[], limit?: number): string;
/** Pure command entry. */
export declare function runSfindCommand(rawInput: string, deps: SfindCommandDeps): Promise<CommandResult>;
/** Register /sfind: silently skip when the host has no commands service. */
export declare function registerSfindCommand(ctx: Context, deps: SfindCommandDeps): void;
//# sourceMappingURL=tui-command.d.ts.map