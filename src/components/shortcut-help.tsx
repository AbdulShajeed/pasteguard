import { SHORTCUTS } from "@/lib/shortcuts";

/** The keyboard shortcuts, as a list that screen readers can walk through. */
export function ShortcutHelp() {
  return (
    <details className="mt-6 rounded-xl border border-zinc-200 p-3 text-sm dark:border-zinc-800">
      <summary className="cursor-pointer font-medium">Keyboard shortcuts</summary>
      <ul className="mt-2 flex list-none flex-col gap-1">
        {SHORTCUTS.map((s) => (
          <li key={s.action} className="flex items-center justify-between gap-4">
            <span>{s.description}</span>
            <kbd className="rounded border border-zinc-300 bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-900">
              {s.keys}
            </kbd>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-zinc-500">
        The / key works anywhere except inside a text field. Alt shortcuts also work while typing.
      </p>
    </details>
  );
}
