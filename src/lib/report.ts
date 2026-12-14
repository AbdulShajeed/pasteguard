import type { Analysis } from "./detect/analyze";
import { KIND_LABELS, LEVEL_LABELS, SEVERITY_LABELS } from "./detect/labels";

export interface ReportInput {
  /** "Pasted text" or a file name. */
  source: string;
  analysis: Analysis;
  /** When the report was made, as an ISO 8601 string. Passed in so the report can be tested. */
  generatedAt: string;
}

function code(s: string): string {
  return "`" + s.replace(/`/g, "'") + "`";
}

function oneLine(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/**
 * A Markdown report of what was found. It holds short snippets with hidden
 * characters shown as markers, never the full checked text.
 */
export function toMarkdownReport({ source, analysis, generatedAt }: ReportInput): string {
  const { findings, risk, length } = analysis;
  const lines: string[] = [
    "# PasteGuard report",
    "",
    `- Source: ${oneLine(source)}`,
    `- Checked: ${generatedAt}`,
    `- Length: ${length.toLocaleString("en-US")} characters`,
    `- Result: **${LEVEL_LABELS[risk.level]}**${findings.length > 0 ? ` (score ${risk.score} of 100)` : ""}`,
  ];
  if (risk.reasons.length > 0) lines.push(`- Why: ${risk.reasons.join("; ")}`);
  lines.push("");

  if (findings.length === 0) {
    lines.push("No hidden characters, hidden text or instruction phrases were found.", "");
  } else {
    lines.push(`## Findings (${findings.length})`, "");
    findings.forEach((f, i) => {
      lines.push(
        `### ${i + 1}. ${KIND_LABELS[f.kind]} (${SEVERITY_LABELS[f.severity]})`,
        "",
        `Line ${f.line}, column ${f.column}.`,
        "",
        f.message,
        "",
        `Context: ${code(f.snippet)}`,
      );
      if (f.hiddenText) lines.push("", `Hidden text: ${code(oneLine(f.hiddenText))}`);
      lines.push("");
    });
  }

  lines.push(
    "---",
    "",
    "PasteGuard reads and flags text. It never follows anything it finds. It can miss tricks it does not know about, so a clean result is not a guarantee.",
    "",
  );
  return lines.join("\n");
}

/** A safe file name for a report, such as pasteguard-report-notes-2026-12-14.md. */
export function reportFilename(source: string, generatedAt: string): string {
  const day = generatedAt.slice(0, 10);
  const stem = source
    .replace(/\.[a-z0-9]+$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `pasteguard-report-${stem ? stem + "-" : ""}${day}.md`;
}
