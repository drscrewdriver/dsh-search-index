/**
 * dsh-search-index client half (0.4 line): entry points + dictionaries/styles.
 *
 * Two mutually exclusive entry shapes are probed through slots.inject:
 * - host declares sidebar.workspaces.session.menu.item + main seat -> page
 *   form (sidebar.panellist row + main page, Ctrl/Cmd+K selects the page);
 * - otherwise -> legacy sidebar.footer.action dialog.
 */
import type { Context } from 'cordis';
import { NS, translate, type LocaleKey } from './locales.ts';
export { NS as SWITCH_SEARCH_LOCALE_NAMESPACE, translate };
export type { LocaleKey };
/** Services declared to the client plugin loader. */
export declare const inject: string[];
/** Footer entry props (structural subset handed by the host). */
export interface SwitchFooterProps {
    wide?: boolean;
}
/** Client plugin body. */
export declare function apply(ctx: Context): void;
//# sourceMappingURL=index.d.ts.map