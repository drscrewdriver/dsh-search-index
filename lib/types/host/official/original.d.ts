import type { OfficialSessionQuery } from './types.ts';
export interface HitOriginal {
    sessionId: string;
    seq: number;
    type: string;
    /** Original user-visible text of the raw event (may be empty for structural events). */
    text: string;
    /** True when the raw event itself is still on the current surface. */
    onSurface: boolean;
    /** Final replacement event seq on the current surface (when traceable). */
    replacedBy?: number;
}
export interface HitOriginalResult {
    ok: boolean;
    item?: HitOriginal;
    error?: string;
    code?: string;
}
export interface OriginalDeps {
    sessionQuery?: OfficialSessionQuery;
}
export declare function parseHitRef(payload: unknown): {
    sessionId: string;
    seq: number;
} | undefined;
/** Resolve one frozen hit's original text and final surface replacement. */
export declare function resolveHitOriginal(payload: unknown, deps: OriginalDeps): Promise<HitOriginalResult>;
//# sourceMappingURL=original.d.ts.map