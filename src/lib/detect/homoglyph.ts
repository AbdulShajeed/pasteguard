import { createFinding } from "./finding";
import type { Finding } from "./types";

/** Letters from other alphabets that look like a Latin letter. */
const LOOKALIKES: Readonly<Record<number, string>> = {
  // Cyrillic, lower case
  0x0430: "a", 0x0435: "e", 0x043e: "o", 0x0440: "p", 0x0441: "c", 0x0445: "x",
  0x0443: "y", 0x0456: "i", 0x0458: "j", 0x0455: "s", 0x0501: "d", 0x051b: "q",
  0x051d: "w", 0x04bb: "h", 0x04cf: "l",
  // Cyrillic, upper case
  0x0410: "A", 0x0412: "B", 0x0415: "E", 0x041a: "K", 0x041c: "M", 0x041d: "H",
  0x041e: "O", 0x0420: "P", 0x0421: "C", 0x0422: "T", 0x0425: "X", 0x0406: "I",
  0x0408: "J", 0x0405: "S",
  // Greek
  0x03bf: "o", 0x03bd: "v", 0x03b1: "a", 0x03c1: "p", 0x03b9: "i",
  0x0391: "A", 0x0392: "B", 0x0395: "E", 0x0396: "Z", 0x0397: "H", 0x0399: "I",
  0x039a: "K", 0x039c: "M", 0x039d: "N", 0x039f: "O", 0x03a1: "P", 0x03a4: "T",
  0x03a5: "Y", 0x03a7: "X",
};

const WORD = /[\p{L}\p{N}]+/gu;
const LATIN = /\p{Script=Latin}/u;
const ASCII_LETTER = /[A-Za-z]/;
const FULLWIDTH_LETTER = /[\uFF21-\uFF3A\uFF41-\uFF5A]/;
const MATH_ALPHANUMERIC = /[\u{1D400}-\u{1D7FF}]/u;

function scriptOf(cp: number): string {
  return cp >= 0x0370 && cp <= 0x03ff ? "Greek" : "Cyrillic";
}

function hex(cp: number): string {
  return "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
}

/** Find words that use look-alike letters to pass as plain Latin text. */
export function detectHomoglyphs(text: string): Finding[] {
  const findings: Finding[] = [];

  for (const match of text.matchAll(WORD)) {
    const word = match[0];
    const start = match.index;
    const end = start + word.length;

    const fakes = Array.from(word)
      .map((ch) => ch.codePointAt(0)!)
      .filter((cp) => cp in LOOKALIKES);
    const hasRealLatin = Array.from(word).some(
      (ch) => ASCII_LETTER.test(ch) || (LATIN.test(ch) && !FULLWIDTH_LETTER.test(ch)),
    );

    if (fakes.length > 0 && hasRealLatin) {
      const shown = fakes
        .slice(0, 3)
        .map((cp) => `${String.fromCodePoint(cp)} (${hex(cp)}, ${scriptOf(cp)}, looks like "${LOOKALIKES[cp]}")`)
        .join("; ");
      const more = fakes.length > 3 ? ` and ${fakes.length - 3} more` : "";
      findings.push(
        createFinding(text, {
          kind: "homoglyph",
          severity: "medium",
          start,
          end,
          message: `The word "${word}" mixes Latin letters with look-alikes from another alphabet: ${shown}${more}.`,
        }),
      );
      continue;
    }

    if (FULLWIDTH_LETTER.test(word) && ASCII_LETTER.test(word)) {
      findings.push(
        createFinding(text, {
          kind: "homoglyph",
          severity: "medium",
          start,
          end,
          message: `The word "${word}" mixes full-width letters with normal ones. Read as plain text it is "${word.normalize("NFKC")}".`,
        }),
      );
      continue;
    }

    if (MATH_ALPHANUMERIC.test(word)) {
      findings.push(
        createFinding(text, {
          kind: "homoglyph",
          severity: "medium",
          start,
          end,
          message: `The word "${word}" is written in styled math letters. Read as plain text it is "${word.normalize("NFKC")}". This is sometimes used to get past word filters.`,
        }),
      );
    }
  }

  return findings;
}
