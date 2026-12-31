/**
 * First-party semantic text extraction for official session surface events.
 *
 * Mirrors the official session-query extractSessionEventText semantics
 * structurally: structural boundaries, embedded raw streams, request
 * envelopes, and unknown declaration-merged events contribute no text.
 */
import type { OfficialSurfaceEvent } from './types.ts';
/** Extract user-visible/searchable semantic text from one surface event. */
export declare function extractEventText(event: OfficialSurfaceEvent): string;
//# sourceMappingURL=text.d.ts.map