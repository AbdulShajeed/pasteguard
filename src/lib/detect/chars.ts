/** Zero-width and other invisible characters, with short names. */
export const INVISIBLE_NAMES: Readonly<Record<number, string>> = {
  0x00ad: "SHY",
  0x034f: "CGJ",
  0x115f: "HCF",
  0x1160: "HJF",
  0x180e: "MVS",
  0x200b: "ZWSP",
  0x200c: "ZWNJ",
  0x200d: "ZWJ",
  0x200e: "LRM",
  0x200f: "RLM",
  0x2060: "WJ",
  0x2061: "FUNC",
  0x2062: "TIMES",
  0x2063: "SEP",
  0x2064: "PLUS",
  0x3164: "HF",
  0xfeff: "BOM",
  0xffa0: "HHF",
};

/** Characters that change the direction text is drawn in. */
export const BIDI_NAMES: Readonly<Record<number, string>> = {
  0x061c: "ALM",
  0x202a: "LRE",
  0x202b: "RLE",
  0x202c: "PDF",
  0x202d: "LRO",
  0x202e: "RLO",
  0x2066: "LRI",
  0x2067: "RLI",
  0x2068: "FSI",
  0x2069: "PDI",
};

const TAG_FIRST = 0xe0000;
const TAG_LAST = 0xe007f;

/** Unicode tag characters (U+E0000 to U+E007F). They draw nothing, but each one mirrors an ASCII letter. */
export function isTagChar(cp: number): boolean {
  return cp >= TAG_FIRST && cp <= TAG_LAST;
}

/** The ASCII character a tag character stands for, or null for the control tags. */
export function decodeTagChar(cp: number): string | null {
  if (!isTagChar(cp)) return null;
  const ascii = cp - TAG_FIRST;
  return ascii >= 0x20 && ascii <= 0x7e ? String.fromCharCode(ascii) : null;
}

/** Variation selectors from the supplement block. They are invisible and can carry data. */
export function isSupplementVariationSelector(cp: number): boolean {
  return cp >= 0xe0100 && cp <= 0xe01ef;
}

export function isInvisibleChar(cp: number): boolean {
  return cp in INVISIBLE_NAMES || isTagChar(cp) || isSupplementVariationSelector(cp);
}

export function isBidiChar(cp: number): boolean {
  return cp in BIDI_NAMES;
}

function hex(cp: number): string {
  return "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
}

/** A short name for a hidden character, such as "ZWSP" or "TAG a". */
export function charName(cp: number): string {
  const decoded = decodeTagChar(cp);
  if (decoded !== null) return `TAG ${decoded}`;
  if (isTagChar(cp)) return `TAG ${hex(cp)}`;
  return INVISIBLE_NAMES[cp] ?? BIDI_NAMES[cp] ?? hex(cp);
}

/** Replace hidden characters with visible markers such as ⟦ZWSP⟧. Everything else, including line breaks, is kept. */
export function revealHidden(text: string): string {
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    out += isInvisibleChar(cp) || isBidiChar(cp) ? `⟦${charName(cp)}⟧` : ch;
  }
  return out;
}

/** Like revealHidden, and also shows line breaks as ↵ so the result fits on one line. */
export function visualizeText(text: string): string {
  return revealHidden(text).replace(/\r/g, "").replace(/\n/g, "↵");
}
