import { charName, isBidiChar } from "./chars";
import { createFinding } from "./finding";
import type { Finding, Severity } from "./types";

const OVERRIDES = new Set([0x202d, 0x202e]);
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

/** Find text-direction control characters (embeddings, overrides and isolates). */
export function detectBidi(text: string): Finding[] {
  const runs: Run[] = [];
  let current: Run | null = null;
  let index = 0;

  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (isBidiChar(cp)) {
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
