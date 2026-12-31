/**
 * Search panel (0.4 line): title rows and content hits both come from the
 * host route, which in turn reads official sessionQuery / sessionSearch.
 */
import { type ReactElement } from 'react';
import type { SwitchSearchConfig } from '../config.ts';
import { type SwitchSessionsService, type SwitchUiWorkspaceService } from './host-api.ts';
import { type LocaleKey } from './locales.ts';
/** Structural settings scope (configForms bound namespace). */
export interface SwitchScopeLike<T> {
    getSnapshot(): {
        status?: 'loading' | 'ready' | 'unavailable';
        value: T | undefined;
        revision?: number;
        writable?: boolean;
    };
    subscribe(listener: () => void): () => void;
    set?(field: string, value: unknown): Promise<void>;
}
/** The locale dictionary face the renderer may hand the panel as t. */
type CardLocale = (key: LocaleKey, params?: Record<string, unknown>) => string;
/** The footer-action owner share (structural subset). */
interface SwitchFooterProps {
    wide: boolean;
}
declare module 'cordis' {
    interface Context {
        sessions?: SwitchSessionsService;
        uiWorkspace?: SwitchUiWorkspaceService;
    }
}
/** Inject the plugin stylesheet once per activation (removed on disposal). */
export declare function injectStyles(): () => void;
/** ------------------------------------------------------------------ view */
/** The floating search panel. */
export declare function SwitchPanel({ t, onClose, open, variant, scope, }: {
    t?: CardLocale;
    onClose: () => void;
    open: (sessionId: string) => void;
    /** dialog = floating overlay (pre-0.1.7); page = fills the main column. */
    variant?: 'dialog' | 'page';
    scope?: SwitchScopeLike<SwitchSearchConfig>;
}): ReactElement;
/** The footer entry: one icon button that opens the search panel. */
export declare function SwitchFooter({ t, wide, open, scope, }: SwitchFooterProps & {
    t?: CardLocale;
    open: (sessionId: string) => void;
    scope?: SwitchScopeLike<SwitchSearchConfig>;
}): ReactElement | null;
export {};
//# sourceMappingURL=panel.d.ts.map