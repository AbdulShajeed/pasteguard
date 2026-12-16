import {
  charName,
  decodeTagChar,
  isInvisibleChar,
  isTagChar,
} from "./chars";
import { createFinding } from "./finding";
import { nearRtlText } from "./rtl";
import type { Finding, Severity } from "./types";

const ZWNJ = 0x200c;
const ZWJ = 0x200d;
const LRM = 0x200e;
const RLM = 0x200f;
const LOW_SEVERITY_SINGLES = new Set([
  0x00ad, 0x034f, 0x200c, 0x200d, 0x200e, 0x200f, 0xfeff,
]);

const PICTOGRAPH = /\p{Extended_Pictographic}/u;
/** Skin tone modifiers and variation selectors can sit between an emoji and its joiner. */
const EMOJI_MODIFIER = /[\u{1F3FB}-\u{1F3FF}\uFE0E\uFE0F]/u;
const NON_LATIN_LETTER = /^(?!\p{Script=Latin})\p{L}/u;
/** The nearest character on one side of index i that is not a skin tone, variation selector or joiner. */
function emojiNeighbour(chars: readonly string[], i: number, step: -1 | 1): { ch: string; at: number } | undefined {
  for (let j = i + step; j >= 0 && j < chars.length; j += step) {
    const ch = chars[j];
    if (EMOJI_MODIFIER.test(ch) || ch.codePointAt(0) === ZWJ) continue;
    return { ch, at: j };
  }
  return undefined;
}

/**
 * True when the joiner at index i joins emoji on both sides, looking past
 * skin tones, variation selectors and repeated joiners. A keycap such as
 * 1️⃣ also counts as an emoji on its side.
 */
function inEmojiSequence(chars: readonly string[], i: number): boolean {
  return isEmojiSide(chars, i, -1) && isEmojiSide(chars, i, 1);
}

function isEmojiSide(chars: readonly string[], i: number, step: -1 | 1): boolean {
  const n = emojiNeighbour(chars, i, step);
  if (!n) return false;
  if (PICTOGRAPH.test(n.ch)) return true;
  if (n.ch === "\u20E3") {
    const base = emojiNeighbour(chars, n.at, step);
    return base !== undefined && /^[0-9#*]$/.test(base.ch);
  }
  return false;
}

/**
 * ZWJ joins emoji and ZWNJ/ZWJ are needed to spell words in scripts like
 * Arabic and Devanagari, so those uses are normal and not reported.
 */
function isLegitimateJoiner(cp: number, before: string | undefined, after: string | undefined, chars: readonly string[], i: number): boolean {
  if (cp !== ZWNJ && cp !== ZWJ) return false;
  if (cp === ZWJ && inEmojiSequence(chars, i)) return true;
  if (!before || !after) return false;
  return NON_LATIN_LETTER.test(before) && NON_LATIN_LETTER.test(after);
}

/** Subdivision flag emoji: a black flag, tag letters for the region (for example "gbsct"), and a cancel tag. */
const SUBDIVISION_FLAGS = new Set(["gbeng", "gbsct", "gbwls"]);
const BLACK_FLAG = "\u{1F3F4}";
const TAG_CANCEL = 0xe007f;

/**
 * Mark the tag characters of well-formed subdivision flag emoji as normal.
 * Only the three flags in the emoji standard count, and only when the tag
 * letters spell exactly that flag, so tag characters that spell anything
 * else are still reported.
 */
function markFlagTags(chars: readonly string[], normal: boolean[]): void {
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] !== BLACK_FLAG) continue;
    let j = i + 1;
    let spelled = "";
    while (j < chars.length && isTagChar(chars[j].codePointAt(0)!) && chars[j].codePointAt(0) !== TAG_CANCEL) {
      spelled += decodeTagChar(chars[j].codePointAt(0)!) ?? "?";
      j++;
    }
    if (j < chars.length && chars[j].codePointAt(0) === TAG_CANCEL && SUBDIVISION_FLAGS.has(spelled)) {
      for (let k = i + 1; k <= j; k++) normal[k] = true;
      i = j;
    }
  }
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
  const flagTags = new Array<boolean>(chars.length).fill(false);
  markFlagTags(chars, flagTags);
  let index = 0;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0)!;
    const next = chars[i + 1];
    const isFlagged =
      isInvisibleChar(cp) &&
      !(cp === 0xfeff && index === 0) &&
      !isLegitimateJoiner(cp, prev, next, chars, i);

    if (isFlagged && !flagTags[i] && !((cp === LRM || cp === RLM) && nearRtlText(chars, i))) {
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
