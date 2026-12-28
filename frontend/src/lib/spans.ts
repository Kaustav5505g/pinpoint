export interface Utf16Span {
  start: number;
  end: number;
}

export function sourceSpanToUtf16(text: string, start: number, end: number): Utf16Span | null {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start) return null;

  const boundaries = [0];
  for (const character of text) boundaries.push(boundaries[boundaries.length - 1] + character.length);
  if (end >= boundaries.length) return null;

  return { start: boundaries[start], end: boundaries[end] };
}
