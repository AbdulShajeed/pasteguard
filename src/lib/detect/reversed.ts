import { decodedFinding } from "./decoded";
import { detectPhrases } from "./phrases";
import type { Finding } from "./types";

/** Reverse by UTF-16 unit, so an index in the reversed text maps straight back to the original. */
export function reverseText(text: string): string {
  let out = "";
  for (let i = text.length - 1; i >= 0; i--) out += text[i];
  return out;
}

/**
 * Find instructions written backwards, such as "snoitcurtsni suoiverp erongi".
 * The whole text is reversed once and the usual phrase rules run on it. A
 * match only counts when the same stretch, read forwards, is not already an
 * instruction, so ordinary text and palindromes are left alone.
 */
export function detectReversed(text: string): Finding[] {
  if (text.length < 8) return [];
  const reversed = reverseText(text);
  const findings: Finding[] = [];
  for (const hit of detectPhrases(reversed)) {
    // Map the span in the reversed text back to the original text.
    const start = text.length - hit.end;
    const end = text.length - hit.start;
    if (detectPhrases(text.slice(start, end)).length > 0) continue;
    findings.push(
      decodedFinding(text, {
        kind: "reversed-text",
        start,
        end,
        decoded: reversed.slice(hit.start, hit.end),
        what: "Text written backwards",
        hits: [hit],
      }),
    );
  }
  return findings.sort((a, b) => a.start - b.start);
}
