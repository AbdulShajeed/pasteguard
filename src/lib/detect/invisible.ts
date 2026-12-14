import {
  charName,
  decodeTagChar,
  isInvisibleChar,
  isTagChar,
} from "./chars";
import { createFinding } from "./finding";
import type { Finding, Severity } from "./types";

const ZWNJ = 0x200c;
const ZWJ = 0x200d;
const LOW_SEVERITY_SINGLES = new Set([
  0x00ad, 0x034f, 0x200c, 0x200d, 0x200e, 0x200f, 0xfeff,
]);

const PICTOGRAPH = /[\p{Extended_Pictographic}\uFE0F]/u;
const NON_LATIN_LETTER = /^(?!\p{Script=Latin})\p{L}/u;

/**
 * ZWJ joins emoji and ZWNJ/ZWJ are needed to spell words in scripts like
 * Arabic and Devanagari, so those uses are normal and not reported.
 */
function isLegitimateJoiner(cp: number, before: string | undefined, after: string | undefined): boolean {
  if (cp !== ZWNJ && cp !== ZWJ) return false;
  if (!before || !after) return false;
  if (cp === ZWJ && PICTOGRAPH.test(before) && PICTOGRAPH.test(after)) return true;
  return NON_LATIN_LETTER.test(before) && NON_LATIN_LETTER.test(after);
}

interface Run {
  start: number;
  end: number;
  cps: number[];
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function severityFor(run: Run): Severity {
  if (run.cps.some(isTagChar)) return "high";
  if (run.cps.length >= 4) return "high";
  if (run.cps.length >= 2) return "medium";
  return LOW_SEVERITY_SINGLES.has(run.cps[0]) ? "low" : "medium";
}

function describeRun(run: Run, hidden: string): string {
  if (run.cps.some(isTagChar)) {
    const decoded = hidden ? ` that spell "${hidden}"` : "";
    return `${plural(run.cps.length, "hidden tag character")}${decoded}. Tag characters draw nothing on screen, but an AI model can read them.`;
  }
  const counts = new Map<string, number>();
  for (const cp of run.cps) {
    const name = charName(cp);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const parts = [...counts].map(([name, n]) => (n > 1 ? `${name}×${n}` : name));
  const lead = plural(run.cps.length, "invisible character");
  const tail =
    run.cps.length >= 4
      ? " A run this long can encode a hidden message."
      : "";
  return `${lead}: ${parts.join(", ")}.${tail}`;
}

/** Find zero-width and other invisible characters, grouping neighbours into one finding. */
export function detectInvisible(text: string): Finding[] {
  const runs: Run[] = [];
  let current: Run | null = null;
  let prev: string | undefined;
  const chars = Array.from(text);
  let index = 0;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0)!;
    const next = chars[i + 1];
    const isFlagged =
      isInvisibleChar(cp) &&
      !(cp === 0xfeff && index === 0) &&
      !isLegitimateJoiner(cp, prev, next);

    if (isFlagged) {
      if (current && current.end === index) {
        current.end = index + ch.length;
        current.cps.push(cp);
      } else {
        current = { start: index, end: index + ch.length, cps: [cp] };
        runs.push(current);
      }
    }
    prev = ch;
    index += ch.length;
  }

  return runs.map((run) => {
    const hidden = run.cps.map((cp) => decodeTagChar(cp) ?? "").join("");
    return createFinding(text, {
      kind: "invisible",
      severity: severityFor(run),
      start: run.start,
      end: run.end,
      message: describeRun(run, hidden),
      ...(hidden ? { hiddenText: hidden } : {}),
    });
  });
}
