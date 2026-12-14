import { buildSegments } from "@/lib/highlight";
import type { Finding, Severity } from "@/lib/detect/types";

const MARK_STYLES: Record<Severity, string> = {
  high: "bg-red-500/25 ring-1 ring-red-500/50",
  medium: "bg-amber-500/25 ring-1 ring-amber-500/50",
  low: "bg-sky-500/25 ring-1 ring-sky-500/50",
};

/** The checked text with every finding marked. Hidden characters are drawn as labelled markers. */
export function HighlightedText({ text, findings }: { text: string; findings: readonly Finding[] }) {
  const segments = buildSegments(text, findings);
  return (
    <pre
      tabIndex={0}
      aria-label="The checked text with findings marked"
      className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-zinc-200 p-3 font-mono text-sm dark:border-zinc-800"
    >
      {segments.map((s, i) =>
        s.severity === null ? (
          <span key={i}>{s.display}</span>
        ) : (
          <mark
            key={i}
            title={s.findings.map((n) => `#${n + 1}: ${findings[n].message}`).join("\n")}
            className={`rounded px-0.5 text-inherit ${MARK_STYLES[s.severity]}`}
          >
            {s.display}
            <sup className="ml-0.5 text-[10px] font-semibold">{s.findings.map((n) => n + 1).join(",")}</sup>
          </mark>
        ),
      )}
    </pre>
  );
}
