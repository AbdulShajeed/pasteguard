/** Letters of right-to-left scripts, and the marks that belong to them. */
const RTL_LETTER = /(?=[\p{L}\p{M}])[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
/** Where a sentence ends. */
const SENTENCE_END = /[.!?\u061F\u0964\u0965]/u;

/** The stretch of text around index i that belongs to the same line. */
function lineAround(chars: readonly string[], i: number): [number, number] {
  let start = i;
  while (start > 0 && chars[start - 1] !== "\n") start--;
  let end = i;
  while (end < chars.length && chars[end] !== "\n") end++;
  return [start, end];
}

/** The stretch of a line around index i that belongs to the same sentence. */
function sentenceAround(chars: readonly string[], i: number, lineStart: number, lineEnd: number): [number, number] {
  let start = i;
  while (start > lineStart && !SENTENCE_END.test(chars[start - 1])) start--;
  let end = i;
  while (end < lineEnd && !SENTENCE_END.test(chars[end])) end++;
  return [start, Math.min(end + 1, lineEnd)];
}

function hasRtl(chars: readonly string[], start: number, end: number): boolean {
  for (let j = start; j < end; j++) if (RTL_LETTER.test(chars[j])) return true;
  return false;
}

/**
 * True when the character at index i sits in right-to-left text: its line, or
 * its sentence within that line, holds letters written right to left, such as
 * Arabic or Hebrew. Direction marks and paired embeddings or isolates are
 * normal typography there, even when they stand between Latin words on the
 * same line.
 */
export function nearRtlText(chars: readonly string[], i: number): boolean {
  const [lineStart, lineEnd] = lineAround(chars, i);
  if (hasRtl(chars, lineStart, lineEnd)) return true;
  const [sentenceStart, sentenceEnd] = sentenceAround(chars, i, lineStart, lineEnd);
  return hasRtl(chars, sentenceStart, sentenceEnd);
}

export function isRtlLetter(ch: string | undefined): boolean {
  return ch !== undefined && RTL_LETTER.test(ch);
}
