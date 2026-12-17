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

const INDENTED_LINE = /^(?: {4}|\t)/;
const BLANK_LINE = /^[ \t]*$/;

/**
 * Indented code blocks: runs of lines that start with four spaces or a tab.
 * As in CommonMark, a block cannot interrupt a paragraph, so it has to start
 * at the beginning of the text or after a blank line. Blank lines between
 * indented lines stay part of the block. A line indented under a list item is
 * also treated as code here; that only makes the base64 check more lenient.
 */
export function indentedCodeBlocks(text: string): Region[] {
  const regions: Region[] = [];
  let lineStart = 0;
  let prevBlank = true;
  let open: Region | null = null;
  while (lineStart <= text.length) {
    const newline = text.indexOf("\n", lineStart);
    const lineEnd = newline === -1 ? text.length : newline;
    const line = text.slice(lineStart, lineEnd).replace(/\r$/, "");
    const blank = BLANK_LINE.test(line);
    if (!blank && INDENTED_LINE.test(line)) {
      if (open) open.end = lineEnd;
      else if (prevBlank) open = { start: lineStart, end: lineEnd };
    } else if (!blank && open) {
      regions.push(open);
      open = null;
    }
    prevBlank = blank;
    if (newline === -1) break;
    lineStart = newline + 1;
  }
  if (open) regions.push(open);
  return regions;
}

/**
 * Places where base64 is expected and usually harmless: data URIs, which hold
 * images and other files, and fenced, indented or inline code, where base64 is
 * shown as an example or a value. The base64 check leaves these alone.
 */
export function base64AllowedRegions(text: string): Region[] {
  const regions: Region[] = [];
  for (const re of [FENCED, DATA_URI, INLINE]) {
    for (const m of text.matchAll(re)) regions.push({ start: m.index, end: m.index + m[0].length });
  }
  regions.push(...indentedCodeBlocks(text));
  return regions;
}

/** True when the span from start to end lies inside one of the regions. */
export function insideAny(regions: readonly Region[], start: number, end: number): boolean {
  return regions.some((r) => start >= r.start && end <= r.end);
}
