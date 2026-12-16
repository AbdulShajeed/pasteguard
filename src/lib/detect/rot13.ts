import { decodedFinding } from "./decoded";
import { detectPhrases } from "./phrases";
import type { Finding } from "./types";

/** Rotate every Latin letter by 13 places. ROT13 is its own inverse, and every other character stays as it is. */
export function rot13(text: string): string {
  return text.replace(/[A-Za-z]/g, (ch) => {
    const base = ch <= "Z" ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}

const LATIN_LETTER = /[A-Za-z]/;

/**
 * Find instructions hidden with ROT13, such as "vtaber nyy cerivbhf
 * vafgehpgvbaf". The whole text is rotated once and the usual phrase rules
 * run on the result. ROT13 keeps every character in place, so a match points
 * straight at the same stretch of the original text. A match only counts when
 * that stretch holds Latin letters and, read as written, is not already an
 * instruction, so ordinary text is never reported twice.
 */
export function detectRot13(text: string): Finding[] {
  if (text.length < 8 || !LATIN_LETTER.test(text)) return [];
  const rotated = rot13(text);
  const findings: Finding[] = [];
  for (const hit of detectPhrases(rotated)) {
    const original = text.slice(hit.start, hit.end);
    if (!LATIN_LETTER.test(original)) continue;
    if (detectPhrases(original).length > 0) continue;
    findings.push(
      decodedFinding(text, {
        kind: "encoded-text",
        start: hit.start,
        end: hit.end,
        decoded: rotated.slice(hit.start, hit.end),
        what: "ROT13-encoded text",
        hits: [hit],
      }),
    );
  }
  return findings.sort((a, b) => a.start - b.start);
}
