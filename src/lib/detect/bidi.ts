import { charName, isBidiChar } from "./chars";
import { createFinding } from "./finding";
import { isRtlLetter, nearRtlText } from "./rtl";
import type { Finding, Severity } from "./types";

const OVERRIDES = new Set([0x202d, 0x202e]);
const ALM = 0x061c;
/** Embeddings and isolates come in pairs and are normal around right-to-left text. Overrides are not. */
const OPENERS: Readonly<Record<number, number>> = { 0x202a: 0x202c, 0x202b: 0x202c, 0x2066: 0x2069, 0x2067: 0x2069, 0x2068: 0x2069 };
const CLOSERS = new Set([0x202c, 0x2069, 0x061c]);

interface Run {
  start: number;
  end: number;
  cps: number[];
}

function severityFor(cps: number[]): Severity {
  if (cps.some((cp) => OVERRIDES.has(cp))) return "high";
  if (cps.every((cp) => CLOSERS.has(cp))) return "low";
  return "medium";
}

function describe(cps: number[]): string {
  const names = [...new Set(cps.map((cp) => charName(cp)))].join(", ");
  const lead = cps.length === 1 ? "A text-direction control character" : `${cps.length} text-direction control characters`;
  if (cps.some((cp) => OVERRIDES.has(cp))) {
    return `${lead} (${names}) that overrides the direction text is drawn in. What you see can be in a different order than what a program or a model reads.`;
  }
  return `${lead} (${names}). It changes how text is ordered on screen, which is rare in plain text.`;
}

/**
 * Positions of direction controls that are normal in right-to-left text: an
 * Arabic letter mark next to right-to-left letters, and a paired embedding or
 * isolate whose contents or surroundings hold right-to-left letters. Overrides
 * (LRO, RLO) are never treated as normal, because they force an order that
 * hides what the text really says.
 */
function normalRtlControls(chars: readonly string[]): Set<number> {
  const normal = new Set<number>();
  for (let i = 0; i < chars.length; i++) {
    const cp = chars[i].codePointAt(0)!;
    if (cp === ALM && nearRtlText(chars, i)) {
      normal.add(i);
      continue;
    }
    const closer = OPENERS[cp];
    if (closer === undefined) continue;
    let depth = 0;
    for (let j = i + 1; j < chars.length; j++) {
      const c = chars[j].codePointAt(0)!;
      if (c in OPENERS) depth++;
      else if (c === closer) {
        if (depth > 0) {
          depth--;
          continue;
        }
        const inside = chars.slice(i + 1, j);
        if (inside.some((x) => isRtlLetter(x)) || nearRtlText(chars, i) || nearRtlText(chars, j)) {
          normal.add(i);
          normal.add(j);
        }
        break;
      } else if (OVERRIDES.has(c)) {
        break;
      }
    }
  }
  return normal;
}

/** Find text-direction control characters (embeddings, overrides and isolates). */
export function detectBidi(text: string): Finding[] {
  const runs: Run[] = [];
  let current: Run | null = null;
  let index = 0;
  const chars = Array.from(text);
  const normal = normalRtlControls(chars);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0)!;
    if (isBidiChar(cp) && !normal.has(i)) {
      if (current && current.end === index) {
        current.end = index + ch.length;
        current.cps.push(cp);
      } else {
        current = { start: index, end: index + ch.length, cps: [cp] };
        runs.push(current);
      }
    }
    index += ch.length;
  }

  return runs.map((run) =>
    createFinding(text, {
      kind: "bidi",
      severity: severityFor(run.cps),
      start: run.start,
      end: run.end,
      message: describe(run.cps),
    }),
  );
}
