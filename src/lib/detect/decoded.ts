import { createFinding } from "./finding";
import type { Finding, FindingKind, Severity } from "./types";

const RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/** The most serious severity among some findings. Expects at least one. */
export function strongest(findings: readonly Finding[]): Severity {
  return [...findings].sort((a, b) => RANK[a.severity] - RANK[b.severity])[0].severity;
}

const MAX_HIDDEN_TEXT = 300;

export interface DecodedInput {
  kind: FindingKind;
  /** Where the encoded text sits in the checked text. */
  start: number;
  end: number;
  /** The readable text that was recovered from it. */
  decoded: string;
  /** What kind of disguise was found, for example "Base64-encoded text". */
  what: string;
  /** Instruction phrases found in the recovered text. Expects at least one. */
  hits: readonly Finding[];
}

/** One finding for text that was disguised and, once recovered, contains an instruction for an AI model. */
export function decodedFinding(text: string, input: DecodedInput): Finding {
  const shown = input.decoded.trim();
  const labels = [...new Set(input.hits.map((h) => h.message))].join(" ");
  return createFinding(text, {
    kind: input.kind,
    severity: strongest(input.hits),
    start: input.start,
    end: input.end,
    message: `${input.what} that contains an instruction for an AI model. ${labels}`,
    hiddenText: shown.length > MAX_HIDDEN_TEXT ? shown.slice(0, MAX_HIDDEN_TEXT) + "…" : shown,
  });
}
