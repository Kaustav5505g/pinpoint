import type { FieldState } from "../types/audit";

export interface HighlightRange {
  key: string;
  label: string;
  state: FieldState;
  start: number;
  end: number;
  displayStart: number;
  displayEnd: number;
  boundaryAdjusted: boolean;
}

export interface Segment {
  start: number;
  end: number;
  /** Ranges covering this segment, most specific (shortest) first. */
  ranges: HighlightRange[];
}

export function snapRangeToWordBoundaries(text: string, start: number, end: number) {
  let displayStart = start;
  let displayEnd = end;
  const isBoundary = (character: string) => /[\s\p{P}\p{S}]/u.test(character);

  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > text.length) {
    return { start, end, adjusted: false };
  }

  while (displayStart > 0) {
    let previousStart = displayStart - 1;
    const lastCodeUnit = text.charCodeAt(previousStart);
    if (lastCodeUnit >= 0xdc00 && lastCodeUnit <= 0xdfff && previousStart > 0) {
      const highCodeUnit = text.charCodeAt(previousStart - 1);
      if (highCodeUnit >= 0xd800 && highCodeUnit <= 0xdbff) previousStart--;
    }

    if (isBoundary(text.slice(previousStart, displayStart))) break;
    displayStart = previousStart;
  }

  while (displayEnd < text.length) {
    const codePoint = text.codePointAt(displayEnd);
    if (codePoint === undefined) break;
    const character = String.fromCodePoint(codePoint);
    if (isBoundary(character)) break;
    displayEnd += character.length;
  }

  return {
    start: displayStart,
    end: displayEnd,
    adjusted: displayStart !== start || displayEnd !== end,
  };
}

export function buildSegments(textLength: number, ranges: HighlightRange[]): Segment[] {
  const valid = ranges.filter(
    (r) => r.displayStart >= 0 && r.displayEnd <= textLength && r.displayEnd > r.displayStart,
  );
  const points = new Set<number>([0, textLength]);
  for (const r of valid) {
    points.add(r.displayStart);
    points.add(r.displayEnd);
  }
  const sorted = [...points].sort((a, b) => a - b);
  const segments: Segment[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (end <= start) continue;
    const covering = valid
      .filter((r) => r.displayStart <= start && r.displayEnd >= end)
      .sort((a, b) => a.displayEnd - a.displayStart - (b.displayEnd - b.displayStart));
    segments.push({ start, end, ranges: covering });
  }
  return segments;
}
