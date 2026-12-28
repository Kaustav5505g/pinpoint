import type { FieldState } from "../types/audit";

export interface HighlightRange {
  key: string;
  label: string;
  state: FieldState;
  start: number;
  end: number;
}

export interface Segment {
  start: number;
  end: number;
  /** Ranges covering this segment, most specific (shortest) first. */
  ranges: HighlightRange[];
}

export function buildSegments(textLength: number, ranges: HighlightRange[]): Segment[] {
  const valid = ranges.filter((r) => r.start >= 0 && r.end <= textLength && r.end > r.start);
  const points = new Set<number>([0, textLength]);
  for (const r of valid) {
    points.add(r.start);
    points.add(r.end);
  }
  const sorted = [...points].sort((a, b) => a - b);
  const segments: Segment[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (end <= start) continue;
    const covering = valid
      .filter((r) => r.start <= start && r.end >= end)
      .sort((a, b) => a.end - a.start - (b.end - b.start));
    segments.push({ start, end, ranges: covering });
  }
  return segments;
}
