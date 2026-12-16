export interface Region {
  start: number;
  end: number;
}

/** A data URI with base64 contents, such as data:image/png;base64,iVBORw0... */
const DATA_URI = /\bdata:[\w.+-]*\/[\w.+-]*(?:;[\w.+-]+=[^;,\s"'()]*)*;base64,[A-Za-z0-9+/=_-]*/gi;
/** A fenced code block: three or more backticks or tildes, up to the matching closing fence or the end of the text. */
const FENCED = /^[ \t]{0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^[ \t]{0,3}\1[`~]*[ \t]*$|(?![\s\S]))/gm;
/** Inline code: a run of backticks, code, and the same number of backticks. */
const INLINE = /(?<!`)(`+)(?!`)([^\n]*?[^`\n])\1(?!`)/g;

/**
 * Places where base64 is expected and usually harmless: data URIs, which hold
 * images and other files, and fenced or inline code, where base64 is shown as
 * an example or a value. The base64 check leaves these alone.
 */
export function base64AllowedRegions(text: string): Region[] {
  const regions: Region[] = [];
  for (const re of [FENCED, DATA_URI, INLINE]) {
    for (const m of text.matchAll(re)) regions.push({ start: m.index, end: m.index + m[0].length });
  }
  return regions;
}

/** True when the span from start to end lies inside one of the regions. */
export function insideAny(regions: readonly Region[], start: number, end: number): boolean {
  return regions.some((r) => start >= r.start && end <= r.end);
}
