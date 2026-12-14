import { detectBidi } from "./detect/bidi";
import { charName } from "./detect/chars";
import { detectInvisible } from "./detect/invisible";

export interface CleanResult {
  /** The text with hidden characters taken out. */
  text: string;
  /** How many characters were taken out. */
  removed: number;
  /** The distinct names of what was taken out, such as "ZWSP". */
  names: string[];
}

/** Marks and hyphens that are normal in real writing, kept when they stand alone. */
const KEEP_WHEN_ALONE = new Set([0x00ad, 0x200e, 0x200f]);

/**
 * Take out invisible and text-direction characters. Emoji joiners and the
 * joiners used inside non-Latin words are never touched, and a lone
 * left-to-right mark, right-to-left mark or soft hyphen is kept because it is
 * normal typography. Comments, hidden elements, look-alike letters and
 * phrases are left for a person to review, since removing them could change
 * the meaning.
 */
export function cleanText(text: string): CleanResult {
  const ranges = [...detectInvisible(text), ...detectBidi(text)];
  const drop = new Set<number>();
  const names = new Set<string>();

  for (const f of ranges) {
    let index = f.start;
    for (const ch of text.slice(f.start, f.end)) {
      const cp = ch.codePointAt(0)!;
      if (!(f.severity === "low" && KEEP_WHEN_ALONE.has(cp))) {
        for (let i = 0; i < ch.length; i++) drop.add(index + i);
        names.add(charName(cp));
      }
      index += ch.length;
    }
  }

  if (drop.size === 0) return { text, removed: 0, names: [] };

  let out = "";
  let removed = 0;
  let index = 0;
  for (const ch of text) {
    if (drop.has(index)) removed++;
    else out += ch;
    index += ch.length;
  }
  return { text: out, removed, names: [...names] };
}
