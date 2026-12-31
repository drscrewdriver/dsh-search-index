/**
 * Split a search snippet by official UTF-16 highlight spans.
 * Spans are clamped to the snippet, sorted, and overlapping spans merged.
 */
export interface HighlightSpan {
    start: number;
    end: number;
}
export interface HighlightPiece {
    text: string;
    mark: boolean;
}
export declare function splitHighlights(snippet: string, highlights: readonly HighlightSpan[] | undefined): HighlightPiece[];
//# sourceMappingURL=highlight.d.ts.map