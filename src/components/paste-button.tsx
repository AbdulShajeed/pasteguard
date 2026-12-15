"use client";

import { useState } from "react";
import { pastedMessage, readClipboardText } from "@/lib/clipboard";

/** Reads the clipboard when the button is pressed and hands the text over. The text stays in the browser. */
export function PasteButton({ onPaste }: { onPaste: (text: string) => void }) {
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function paste() {
    const result = await readClipboardText(typeof navigator === "undefined" ? undefined : navigator.clipboard);
    if (result.ok) {
      onPaste(result.text);
      setFailed(false);
      setMessage(pastedMessage(result.text.length));
    } else {
      setFailed(true);
      setMessage(result.message);
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={paste}
        className="rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
      >
        Paste from clipboard
      </button>
      <p
        role="status"
        className={`mt-2 text-xs ${failed ? "text-amber-700 dark:text-amber-300" : "text-zinc-600 dark:text-zinc-400"}`}
      >
        {message}
      </p>
    </div>
  );
}
