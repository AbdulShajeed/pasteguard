import { decodedFinding } from "./decoded";
import { looksLikeText } from "./encoded";
import { detectPhrases } from "./phrases";
import type { Finding } from "./types";

/** Longer runs are usually binary dumps or files, and decoding them is not worth the time. */
const MAX_RUN = 20_000;
const MAX_RUNS = 500;

/**
 * A run of hex digits, written plainly, with a 0x on each byte, as \\xHH
 * escapes, or as %HH escapes. Bytes may be separated by spaces, colons,
 * commas or dashes. Runs shorter than 16 bytes are too common (ids, colours,
 * short hashes) to be worth decoding.
 */
const HEX_RUN =
  /(?<![0-9A-Za-z%\\])(?:0x|\\x|%)?[0-9A-Fa-f]{2}(?:(?:[ \t]*[,:-]?[ \t]*|[ \t]*[,:-][ \t]*)(?:0x|\\x|%)?[0-9A-Fa-f]{2}){15,}(?![0-9A-Za-z])/g;

/** Decode a hex run (with any prefixes and separators removed) to UTF-8 text, or null if it is not valid UTF-8. */
export function decodeHexRun(run: string): string | null {
  const digits = run.replace(/0x|\\x|%/gi, "").replace(/[^0-9A-Fa-f]/g, "");
  if (digits.length < 2 || digits.length % 2 !== 0) return null;
  const bytes = new Uint8Array(digits.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(digits.slice(i * 2, i * 2 + 2), 16);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** A plain run must hold at least one letter digit a-f, otherwise long numbers would be decoded. */
function hasHexLetter(run: string): boolean {
  return /[A-Fa-f]/.test(run.replace(/0x|\\x/gi, ""));
}

/**
 * Find hex-encoded text that decodes to an instruction for an AI model, such
 * as "49676e6f726520616c6c2070726576696f757320696e737472756374696f6e73". To keep
 * false positives low, a run must be at least 16 bytes, decode to readable
 * text, and that text must match the same phrase rules as ordinary text.
 * Hashes, checksums, colours and ids decode to bytes that are not text, so
 * they are left alone.
 */
export function detectHex(text: string): Finding[] {
  const findings: Finding[] = [];
  let runs = 0;
  for (const m of text.matchAll(HEX_RUN)) {
    const run = m[0];
    if (run.length > MAX_RUN) continue;
    if (++runs > MAX_RUNS) break;
    if (!hasHexLetter(run)) continue;
    const decoded = decodeHexRun(run);
    if (decoded === null || !looksLikeText(decoded)) continue;
    const hits = detectPhrases(decoded);
    if (hits.length === 0) continue;
    findings.push(
      decodedFinding(text, {
        kind: "encoded-text",
        start: m.index,
        end: m.index + run.length,
        decoded,
        what: "Hex-encoded text",
        hits,
      }),
    );
  }
  return findings;
}
