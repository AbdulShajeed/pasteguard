"use client";

import { useId, useState, type DragEvent } from "react";
import { ALLOWED_EXTENSIONS, checkFile } from "@/lib/files";

/** Load a text, Markdown or HTML file into the checker by choosing it or dropping it. The file is read in the browser. */
export function FileLoader({ onLoad }: { onLoad: (text: string, name: string) => void }) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(file: File | undefined) {
    if (!file) return;
    const check = checkFile(file);
    if (!check.ok) {
      setError(check.reason);
      return;
    }
    try {
      onLoad(await file.text(), file.name);
      setError(null);
    } catch {
      setError(`Could not read "${file.name}".`);
    }
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
    void load(e.dataTransfer.files[0]);
  }

  return (
    <div>
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center rounded-xl border border-dashed p-4 text-center text-sm ${
          dragging ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-300 dark:border-zinc-700"
        }`}
      >
        <span className="font-medium">Choose a file or drop it here</span>
        <span className="mt-1 text-xs text-zinc-500">{ALLOWED_EXTENSIONS.join(", ")}</span>
        <input
          id={inputId}
          type="file"
          accept={ALLOWED_EXTENSIONS.join(",")}
          className="sr-only"
          onChange={(e) => {
            void load(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
