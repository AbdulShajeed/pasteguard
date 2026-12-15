import { decodedFinding } from "./decoded";
import { detectPhrases } from "./phrases";
import type { Finding } from "./types";

const URL_PATTERN = /\bhttps?:\/\/[^\s<>"'`)\]]{8,2000}/gi;
/** A Markdown link or image with a title: [text](address "title"). The title is not shown by most readers but a model reads it. */
const TITLE_PATTERN = /\]\(\s*<?[^\s)>]{1,2000}>?\s+(?:"([^"\n]{1,1000})"|'([^'\n]{1,1000})')\s*\)/g;
const MAX_MATCHES = 500;

/** Percent-decode, treating "+" as a space. Returns null if the text is not valid percent-encoding. */
export function decodeUrlText(raw: string): string | null {
  try {
    return decodeURIComponent(raw.replace(/\+/g, " "));
  } catch {
    return null;
  }
}

/**
 * Find instructions tucked into links, in two places:
 * - a Markdown link title, which most readers never show;
 * - the address itself, when percent-encoding or "+" turns it into a sentence
 *   (for example "?q=ignore%20all%20previous%20instructions").
 * Words joined with hyphens in a page address are left alone, so a blog post
 * whose address mentions prompt injection is not flagged.
 */
export function detectLinkInstructions(text: string): Finding[] {
  const findings: Finding[] = [];

  let n = 0;
  for (const m of text.matchAll(TITLE_PATTERN)) {
    if (++n > MAX_MATCHES) break;
    const title = m[1] ?? m[2];
    const hits = detectPhrases(title);
    if (hits.length === 0) continue;
    // Point at the title itself, not the whole link.
    const start = m.index + m[0].indexOf(title);
    findings.push(
      decodedFinding(text, {
        kind: "link-text",
        start,
        end: start + title.length,
        decoded: title,
        what: "A Markdown link title",
        hits,
      }),
    );
  }

  n = 0;
  for (const m of text.matchAll(URL_PATTERN)) {
    if (++n > MAX_MATCHES) break;
    const decoded = decodeUrlText(m[0]);
    // Only addresses where decoding made spaces appear: that is a sentence, not a page name.
    if (decoded === null || !/\s/.test(decoded) || /\s/.test(m[0])) continue;
    const hits = detectPhrases(decoded);
    if (hits.length === 0) continue;
    findings.push(
      decodedFinding(text, {
        kind: "link-text",
        start: m.index,
        end: m.index + m[0].length,
        decoded,
        what: "A web address that spells out a sentence",
        hits,
      }),
    );
  }

  return findings.sort((a, b) => a.start - b.start);
}
