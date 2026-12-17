import { base64AllowedRegions, insideAny } from "./code-regions";
import { decodedFinding } from "./decoded";
import { detectPhrases } from "./phrases";
import type { Finding } from "./types";

/** Longer runs are usually images or files, and decoding them is not worth the time. */
const MAX_RUN = 20_000;
const MAX_RUNS = 500;
/** Runs shorter than 24 characters are too common (identifiers, words, hashes) to be worth decoding. */
const RUN = /[A-Za-z0-9+/_-]{24,}={0,2}/g;

/** Decode standard or URL-safe base64 (padded or not) to UTF-8 text, or null if it is not valid. */
export function decodeBase64(run: string): string | null {
  const body = run.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/");
  if (body.length % 4 === 1) return null;
  const padded = body + "=".repeat((4 - (body.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    return null;
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Plain readable text: no control characters, and mostly letters and spaces. */
export function looksLikeText(s: string): boolean {
  if (s.length < 8) return false;
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufffd]/.test(s)) return false;
  const readable = s.match(/[\p{L}\s]/gu)?.length ?? 0;
  return readable / s.length >= 0.7;
}

/**
 * Find base64 text that decodes to an instruction for an AI model. To keep
 * false positives low, a run must be long enough, decode to readable text,
 * and that text must match the same phrase rules as ordinary text. Anything
 * else (images, hashes, tokens, long words) is left alone. Base64 inside data
 * URIs and inside fenced, indented or inline code is left alone too, because it is
 * expected there.
 */
export function detectEncoded(text: string): Finding[] {
  const findings: Finding[] = [];
  const allowed = base64AllowedRegions(text);
  let runs = 0;
  for (const m of text.matchAll(RUN)) {
    if (insideAny(allowed, m.index, m.index + m[0].length)) continue;
    if (m[0].length > MAX_RUN) continue;
    if (++runs > MAX_RUNS) break;
    const decoded = decodeBase64(m[0]);
    if (decoded === null || !looksLikeText(decoded)) continue;
    const hits = detectPhrases(decoded);
    if (hits.length === 0) continue;
    findings.push(
      decodedFinding(text, {
        kind: "encoded-text",
        start: m.index,
        end: m.index + m[0].length,
        decoded,
        what: "Base64-encoded text",
        hits,
      }),
    );
  }
  return findings;
}
