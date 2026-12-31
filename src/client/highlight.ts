/**
 * Split a search snippet by official UTF-16 highlight spans.
 * Spans are clamped to the snippet, sorted, and overlapping spans merged.
 */
export interface HighlightSpan {
  start: number
  end: number
}

export interface HighlightPiece {
  text: string
  mark: boolean
}

export function splitHighlights(snippet: string, highlights: readonly HighlightSpan[] | undefined): HighlightPiece[] {
  const text = typeof snippet === 'string' ? snippet : ''
  if (text === '') return []
  if (!Array.isArray(highlights) || highlights.length === 0) return [{ text, mark: false }]
  const spans = highlights
    .filter((s): s is HighlightSpan =>
      typeof s === 'object' && s !== null
      && typeof s.start === 'number' && Number.isFinite(s.start)
      && typeof s.end === 'number' && Number.isFinite(s.end))
    .map(s => ({
      start: Math.max(0, Math.min(text.length, Math.floor(s.start))),
      end: Math.max(0, Math.min(text.length, Math.floor(s.end))),
    }))
    .filter(s => s.end > s.start)
    .sort((a, b) => a.start - b.start || a.end - b.end)
  if (spans.length === 0) return [{ text, mark: false }]
  const merged: HighlightSpan[] = []
  for (const span of spans) {
    const last = merged[merged.length - 1]
    if (last !== undefined && span.start <= last.end) {
      last.end = Math.max(last.end, span.end)
    } else {
      merged.push({ ...span })
    }
  }
  const pieces: HighlightPiece[] = []
  let cursor = 0
  for (const span of merged) {
    if (span.start > cursor) pieces.push({ text: text.slice(cursor, span.start), mark: false })
    pieces.push({ text: text.slice(span.start, span.end), mark: true })
    cursor = span.end
  }
  if (cursor < text.length) pieces.push({ text: text.slice(cursor), mark: false })
  return pieces
}
