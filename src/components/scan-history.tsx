"use client";

import { LEVEL_LABELS } from "@/lib/detect/labels";
import { useScanHistory } from "@/lib/history/browser";

/** Saved results, kept in this browser. The checked text itself is never saved. */
export function ScanHistory() {
  const { entries, remove, clear } = useScanHistory();

  return (
    <section aria-labelledby="history" className="mt-12">
      <div className="flex items-center justify-between">
        <h2 id="history" className="text-lg font-semibold">
          Saved results
        </h2>
        {entries.length > 0 && (
          <button type="button" onClick={clear} className="text-sm font-medium underline">
            Clear all
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-zinc-500">
        Only the score, size and source are saved in this browser. The text you check is never saved.
      </p>
      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">Nothing saved yet.</p>
      ) : (
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="py-2 font-medium">Source</th>
              <th className="py-2 font-medium">Result</th>
              <th className="py-2 text-right font-medium">Findings</th>
              <th className="py-2 text-right font-medium">Characters</th>
              <th className="py-2 text-right font-medium">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="border-t border-zinc-200 dark:border-zinc-800">
                <td className="py-2">
                  {e.source}
                  <div className="text-xs text-zinc-500">{e.at.slice(0, 16).replace("T", " ")} UTC</div>
                </td>
                <td className="py-2">
                  {LEVEL_LABELS[e.level]}
                  {e.findingCount > 0 && <span className="text-zinc-500"> ({e.score}/100)</span>}
                </td>
                <td className="py-2 text-right">{e.findingCount}</td>
                <td className="py-2 text-right">{e.length.toLocaleString("en-US")}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => remove(e.id)}
                    aria-label={`Remove saved result for ${e.source}`}
                    className="text-xs underline"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
