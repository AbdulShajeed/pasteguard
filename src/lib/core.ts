/**
 * PasteGuard's checks as one standalone module. Everything reachable from here
 * is plain TypeScript with no Next.js, React, DOM or network code, so other
 * hosts such as the browser extension in extension/ can bundle it as is.
 */
import { analyze, type Analysis } from "./detect/analyze";
import { KIND_LABELS, LEVEL_LABELS, SEVERITY_LABELS } from "./detect/labels";
import type { RiskLevel } from "./detect/score";
import type { FindingKind, Severity } from "./detect/types";

export { analyze, type Analysis } from "./detect/analyze";
export { cleanText, type CleanResult } from "./clean";
export { KIND_LABELS, LEVEL_LABELS, SEVERITY_LABELS } from "./detect/labels";
export type { Risk, RiskLevel } from "./detect/score";
export type { Finding, FindingKind, Severity } from "./detect/types";

/** Risk levels from lowest to highest. */
export const RISK_LEVELS: readonly RiskLevel[] = ["clean", "low", "medium", "high"];

/** True when `level` is at least `minimum`, for example "high" meets "medium". */
export function meetsLevel(level: RiskLevel, minimum: RiskLevel): boolean {
  return RISK_LEVELS.indexOf(level) >= RISK_LEVELS.indexOf(minimum);
}

export interface SummaryFinding {
  kind: FindingKind;
  label: string;
  severity: Severity;
  severityLabel: string;
  line: number;
  column: number;
  message: string;
}

/**
 * A short result for small screens such as a toast or a popup. It has no
 * snippets, so it holds as little of the checked text as possible.
 */
export interface CheckSummary {
  level: RiskLevel;
  levelLabel: string;
  score: number;
  reasons: string[];
  findings: SummaryFinding[];
  /** How many findings there were before `limit` was applied. */
  total: number;
  /** Length of the checked text in UTF-16 units. */
  length: number;
}

/** Turn an analysis into a summary with at most `limit` findings, most severe first. */
export function summarize(analysis: Analysis, limit = 20): CheckSummary {
  const rank: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  const ordered = [...analysis.findings].sort(
    (a, b) => rank[a.severity] - rank[b.severity] || a.start - b.start,
  );
  return {
    level: analysis.risk.level,
    levelLabel: LEVEL_LABELS[analysis.risk.level],
    score: analysis.risk.score,
    reasons: analysis.risk.reasons,
    findings: ordered.slice(0, Math.max(0, limit)).map((f) => ({
      kind: f.kind,
      label: KIND_LABELS[f.kind],
      severity: f.severity,
      severityLabel: SEVERITY_LABELS[f.severity],
      line: f.line,
      column: f.column,
      message: f.message,
    })),
    total: analysis.findings.length,
    length: analysis.length,
  };
}

/** Analyze text and summarize it in one step. */
export function check(text: string, limit?: number): CheckSummary {
  return summarize(analyze(text), limit);
}
