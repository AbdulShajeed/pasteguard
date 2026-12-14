import { revealHidden } from "./detect/chars";
import type { Finding, Severity } from "./detect/types";

export interface Segment {
  /** The original text of this piece. */
  text: string;
  /** What to draw: the text with hidden characters shown as markers. */
  display: string;
  /** Indexes into the findings array that cover this piece. Empty for plain text. */
  findings: number[];
  /** The highest severity among the findings that cover this piece. */
  severity: Severity | null;
}

const RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/** Cut the text into pieces so that every piece is either untouched or covered by the same set of findings. */
export function buildSegments(text: string, findings: readonly Finding[]): Segment[] {
  const cuts = new Set<number>([0, text.length]);
  for (const f of findings) {
    cuts.add(Math.max(0, Math.min(f.start, text.length)));
    cuts.add(Math.max(0, Math.min(f.end, text.length)));
  }
  const points = [...cuts].sort((a, b) => a - b);

  const segments: Segment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    if (start === end) continue;
    const covering: number[] = [];
    findings.forEach((f, index) => {
      if (f.start <= start && f.end >= end) covering.push(index);
    });
    let severity: Severity | null = null;
    for (const index of covering) {
      const s = findings[index].severity;
      if (severity === null || RANK[s] < RANK[severity]) severity = s;
    }
    const piece = text.slice(start, end);
    segments.push({ text: piece, display: revealHidden(piece), findings: covering, severity });
  }
  return segments;
}
