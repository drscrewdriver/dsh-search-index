/**
 * locate-rows: project the current surface (sessionQuery.readSurface) into
 * locatable rows carrying seq, event type, text, and turn distance.
 */
import { extractEventText } from './text.ts'
import type { OfficialSurfaceEvent } from './types.ts'

export interface LocateRow {
  seq: number
  type: string
  text: string
  /** Zero-based turn index of the row (count of preceding turn/start events). */
  turn: number
  /** Turns between this row's turn and the latest turn of the surface. */
  turnGap: number
}

function isRecordEvent(value: unknown): value is OfficialSurfaceEvent {
  return typeof value === 'object' && value !== null
    && typeof (value as OfficialSurfaceEvent).seq === 'number'
    && typeof (value as OfficialSurfaceEvent).type === 'string'
}

/** Build locatable rows from one session's surface events. */
export function buildLocateRows(events: readonly OfficialSurfaceEvent[] | undefined): LocateRow[] {
  if (!Array.isArray(events) || events.length === 0) return []
  let turnStarts = 0
  for (const event of events) {
    if (isRecordEvent(event) && event.type === 'turn/start') turnStarts += 1
  }
  const latestTurn = Math.max(0, turnStarts - 1)
  let currentTurn = -1
  const rows: LocateRow[] = []
  for (const event of events) {
    if (!isRecordEvent(event)) continue
    if (event.type === 'turn/start') {
      currentTurn += 1
      continue
    }
    const text = extractEventText(event)
    if (text.length === 0) continue
    const turn = Math.max(0, currentTurn)
    rows.push({
      seq: event.seq,
      type: event.type,
      text,
      turn,
      turnGap: Math.max(0, latestTurn - turn),
    })
  }
  return rows
}
