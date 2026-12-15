import { SHORTCUTS } from "@/lib/shortcuts";

const KEYS = SHORTCUTS.find((s) => s.action === "paste")!;

/** The button for reading the clipboard. The checker does the reading, so the keyboard shortcut can use it too. */
export function PasteButton({
  onClick,
  message,
  failed,
}: {
  onClick: () => void;
  message: string | null;
  failed: boolean;
}) {
  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={onClick}
        aria-keyshortcuts={KEYS.aria}
        title={`${KEYS.description} (${KEYS.keys})`}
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
