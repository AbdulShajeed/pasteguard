"use client";

import { toMarkdownReport, reportFilename } from "@/lib/report";
import type { Analysis } from "@/lib/detect/analyze";

/** Downloads a Markdown report of the findings. It is made in the browser and holds only short snippets, not the whole text. */
export function ReportButton({ source, analysis }: { source: string; analysis: Analysis }) {
  function download() {
    // The clock is read only when the button is pressed, never while the page is prerendered.
    const generatedAt = new Date().toISOString();
    const markdown = toMarkdownReport({ source, analysis, generatedAt });
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = reportFilename(source, generatedAt);
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={download}
      className="mt-3 rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
    >
      Download report (.md)
    </button>
  );
}
