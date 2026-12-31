import type { OfficialSurfaceEvent } from './types.ts';
export interface LocateRow {
    seq: number;
    type: string;
    text: string;
    /** Zero-based turn index of the row (count of preceding turn/start events). */
    turn: number;
    /** Turns between this row's turn and the latest turn of the surface. */
    turnGap: number;
}
/** Build locatable rows from one session's surface events. */
export declare function buildLocateRows(events: readonly OfficialSurfaceEvent[] | undefined): LocateRow[];
//# sourceMappingURL=rows.d.ts.map