import { SAMPLES, type Sample } from "@/lib/samples";

/** One-click example texts. They are made up, and PasteGuard only reads and flags them. */
export function SamplePicker({ onPick }: { onPick: (sample: Sample) => void }) {
  return (
    <section aria-labelledby="samples" className="mt-6">
      <h2 id="samples" className="text-sm font-medium">
        Try an example
      </h2>
      <p className="mt-1 text-xs text-zinc-500">
        Made-up texts for trying the checker. The ones with instructions only ask for harmless things.
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {SAMPLES.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onPick(s)}
              title={s.description}
              className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              <span className="mr-1.5 rounded bg-zinc-200 px-1 py-0.5 text-[10px] font-semibold uppercase dark:bg-zinc-800">
                Example
              </span>
              {s.label}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
