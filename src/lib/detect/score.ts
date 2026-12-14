import type { Finding, FindingKind, Severity } from "./types";

export type RiskLevel = "clean" | "low" | "medium" | "high";

export interface Risk {
  /** 0 to 100. 0 means nothing was found. */
  score: number;
  level: RiskLevel;
  counts: Record<Severity, number>;
  /** Short plain-language reasons for the level. */
  reasons: string[];
}

const WEIGHT: Record<Severity, number> = { high: 40, medium: 15, low: 3 };
const RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
/** Findings that carry text a reader cannot see. */
const CARRIERS: ReadonlySet<FindingKind> = new Set(["invisible", "html-comment", "hidden-text"]);
const COMBO_BONUS = 25;

function overlaps(a: Finding, b: Finding): boolean {
  return a.start < b.end && b.start < a.end;
}

function levelFor(score: number, count: number): RiskLevel {
  if (count === 0) return "clean";
  if (score >= 40) return "high";
  if (score >= 15) return "medium";
  return "low";
}

/**
 * Combine findings into one score. Within one kind, the first finding counts
 * in full and each further one counts half, so a long file with many small
 * notes is not treated like an attack. Hidden text that also contains
 * instructions for an AI adds a bonus, because that pairing is the real signal.
 */
export function assessRisk(findings: readonly Finding[]): Risk {
  const counts: Record<Severity, number> = { high: 0, medium: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;

  const byKind = new Map<FindingKind, Finding[]>();
  for (const f of findings) {
    const list = byKind.get(f.kind) ?? [];
    list.push(f);
    byKind.set(f.kind, list);
  }

  let raw = 0;
  for (const list of byKind.values()) {
    const sorted = [...list].sort((a, b) => RANK[a.severity] - RANK[b.severity]);
    sorted.forEach((f, i) => {
      raw += i === 0 ? WEIGHT[f.severity] : WEIGHT[f.severity] / 2;
    });
  }

  const reasons: string[] = [];
  if (counts.high > 0) reasons.push(`${counts.high} high-severity finding${counts.high === 1 ? "" : "s"}`);
  if (counts.medium > 0) reasons.push(`${counts.medium} medium-severity finding${counts.medium === 1 ? "" : "s"}`);
  if (counts.low > 0) reasons.push(`${counts.low} low-severity finding${counts.low === 1 ? "" : "s"}`);

  const phrases = findings.filter((f) => f.kind === "injection-phrase");
  const hiddenWithInstructions = findings.some(
    (c) => CARRIERS.has(c.kind) && phrases.some((p) => overlaps(c, p)),
  );
  if (hiddenWithInstructions) {
    raw += COMBO_BONUS;
    reasons.push("Hidden text contains instructions for an AI model");
  }

  const score = Math.min(100, Math.round(raw));
  return { score, level: levelFor(score, findings.length), counts, reasons };
}
