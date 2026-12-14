"use client";

import { useState } from "react";
import { cleanText } from "@/lib/clean";

/** Copies the text to the clipboard with invisible and text-direction characters taken out. */
export function CleanCopyButton({ text }: { text: string }) {
  const [message, setMessage] = useState<string | null>(null);

  async function copy() {
    const result = cleanText(text);
    try {
      await navigator.clipboard.writeText(result.text);
      setMessage(
        result.removed === 0
          ? "Copied. There were no hidden characters to remove."
          : `Copied with ${result.removed} hidden character${result.removed === 1 ? "" : "s"} removed.`,
      );
    } catch {
      setMessage("Could not copy. Your browser blocked clipboard access.");
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={copy}
        className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
      >
        Copy clean text
      </button>
      <p role="status" className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
        {message ?? "Removes invisible and text-direction characters only. Comments, hidden text, look-alike letters and instruction phrases are left for you to review."}
      </p>
    </div>
  );
}
