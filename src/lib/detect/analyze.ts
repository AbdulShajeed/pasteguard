import { detectBidi } from "./bidi";
import { detectEncoded } from "./encoded";
import { createFinding } from "./finding";
import { detectHiddenMarkup } from "./hidden";
import { detectHex } from "./hex";
import { detectHomoglyphs } from "./homoglyph";
import { detectInvisible } from "./invisible";
import { detectLeetspeak } from "./leetspeak";
import { detectLinkInstructions } from "./links";
import { detectPhrases } from "./phrases";
import { detectReversed } from "./reversed";
import { detectRot13 } from "./rot13";
import { assessRisk, type Risk } from "./score";
import type { Finding, Severity } from "./types";

export interface Analysis {
  findings: Finding[];
  risk: Risk;
  /** Length of the checked text in UTF-16 units. */
  length: number;
}

const RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/**
 * Hidden tag characters spell text that is not in the checked string as
 * normal characters, so look for instruction phrases inside what they spell.
 */
function phrasesInDecodedText(text: string, carriers: readonly Finding[]): Finding[] {
  const extra: Finding[] = [];
  for (const carrier of carriers) {
    if (carrier.kind !== "invisible" || !carrier.hiddenText) continue;
    for (const hit of detectPhrases(carrier.hiddenText)) {
      extra.push(
        createFinding(text, {
          kind: "injection-phrase",
          severity: hit.severity,
          start: carrier.start,
          end: carrier.end,
          message: `The hidden text contains an instruction for an AI model. ${hit.message}`,
          hiddenText: carrier.hiddenText,
        }),
      );
    }
  }
  return extra;
}

/** Run every check on the text and score the result. Nothing in the text is acted on. */
export function analyze(text: string): Analysis {
  const base = [
    ...detectInvisible(text),
    ...detectBidi(text),
    ...detectHomoglyphs(text),
    ...detectHiddenMarkup(text),
    ...detectPhrases(text),
    ...detectEncoded(text),
    ...detectHex(text),
    ...detectRot13(text),
    ...detectLeetspeak(text),
    ...detectReversed(text),
    ...detectLinkInstructions(text),
  ];
  const findings = [...base, ...phrasesInDecodedText(text, base)].sort(
    (a, b) => a.start - b.start || RANK[a.severity] - RANK[b.severity],
  );
  return { findings, risk: assessRisk(findings), length: text.length };
}
