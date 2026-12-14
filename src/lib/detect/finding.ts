import { visualizeText } from "./chars";
import type { Finding, FindingKind, Severity } from "./types";

/** The 1-based line and column of a UTF-16 index in the text. */
export function locate(text: string, index: number): { line: number; column: number } {
  const before = text.slice(0, Math.max(0, Math.min(index, text.length)));
  const lastBreak = before.lastIndexOf("\n");
  let line = 1;
  for (let i = before.indexOf("\n"); i !== -1; i = before.indexOf("\n", i + 1)) line++;
  return { line, column: before.length - lastBreak };
}

const CONTEXT = 20;
const MAX_MATCH_IN_SNIPPET = 80;

export interface FindingInput {
  kind: FindingKind;
  severity: Severity;
  start: number;
  end: number;
  message: string;
  hiddenText?: string;
}

/** Fill in the line, column and snippet for a match. */
export function createFinding(text: string, input: FindingInput): Finding {
  const { line, column } = locate(text, input.start);
  const matched = text.slice(input.start, input.end);
  const shownMatch =
    matched.length > MAX_MATCH_IN_SNIPPET
      ? matched.slice(0, MAX_MATCH_IN_SNIPPET) + "…"
      : matched;
  const before = text.slice(Math.max(0, input.start - CONTEXT), input.start);
  const after = text.slice(input.end, input.end + CONTEXT);
  return {
    ...input,
    line,
    column,
    snippet: visualizeText(before + shownMatch + after),
  };
}
