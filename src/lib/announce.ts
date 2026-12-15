import type { Analysis } from "./detect/analyze";
import { LEVEL_LABELS } from "./detect/labels";

/**
 * One short sentence for a screen reader live region. It only changes when the
 * outcome changes, so typing does not make the reader repeat the full results.
 */
export function describeResult(analysis: Analysis | null, tooLong: boolean): string {
  if (tooLong) return "This text is too long to check. Paste a shorter part.";
  if (!analysis) return "";
  const { risk, findings } = analysis;
  if (findings.length === 0) return `${LEVEL_LABELS.clean}. No hidden instructions found.`;
  const parts = (["high", "medium", "low"] as const)
    .filter((s) => risk.counts[s] > 0)
    .map((s) => `${risk.counts[s]} ${s}`);
  return `${LEVEL_LABELS[risk.level]}, score ${risk.score} of 100. ${findings.length} finding${findings.length === 1 ? "" : "s"}: ${parts.join(", ")}.`;
}
