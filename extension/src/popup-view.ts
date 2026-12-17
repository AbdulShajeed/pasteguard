import type { CheckResult } from "./copy-check";

export interface PopupView {
  heading: string;
  detail: string;
  level: string;
  findings: { title: string; message: string; where: string }[];
}

/** "just now", "5 minutes ago", "2 hours ago". */
export function timeAgo(at: number, now: number): string {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"} ago`;
}

/** What the popup shows for the last check on this page, or for no check yet. */
export function popupView(result: CheckResult | null, now: number): PopupView {
  if (!result) {
    return {
      heading: "Nothing checked on this page yet",
      detail: "Copy some text on this page and PasteGuard will check it.",
      level: "none",
      findings: [],
    };
  }
  const { summary } = result;
  const chars = `${summary.length.toLocaleString("en")} character${summary.length === 1 ? "" : "s"}`;
  const extra = summary.total > summary.findings.length ? `, showing ${summary.findings.length} of ${summary.total}` : "";
  const parts = [`Copied ${timeAgo(result.at, now)}, ${chars}${extra}.`];
  if (result.truncated) parts.push("Only the start of this long copy was checked.");
  if (summary.reasons.length > 0) parts.push(summary.reasons.join(", ") + ".");
  return {
    heading: summary.level === "clean" ? "Nothing hidden in the last copy" : `${summary.levelLabel} (score ${summary.score})`,
    detail: parts.join(" "),
    level: summary.level,
    findings: summary.findings.map((f) => ({
      title: `${f.label} · ${f.severityLabel}`,
      message: f.message,
      where: `Line ${f.line}, column ${f.column}`,
    })),
  };
}
