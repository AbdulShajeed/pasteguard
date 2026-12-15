"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { CleanCopyButton } from "@/components/clean-copy-button";
import { ReportButton } from "@/components/report-button";
import { SamplePicker } from "@/components/sample-picker";
import { useScanHistory } from "@/lib/history/browser";
import { FileLoader } from "@/components/file-loader";
import { PasteButton } from "@/components/paste-button";
import { HighlightedText } from "@/components/highlighted-text";
import { analyze } from "@/lib/detect/analyze";
import { KIND_LABELS, LEVEL_LABELS, SEVERITY_LABELS } from "@/lib/detect/labels";
import type { RiskLevel } from "@/lib/detect/score";
import type { Severity } from "@/lib/detect/types";

/** Longer text is not checked live, to keep typing smooth. */
export const MAX_CHARS = 200_000;

const LEVEL_STYLES: Record<RiskLevel, string> = {
  clean: "border-emerald-500/40 bg-emerald-500/5 text-emerald-800 dark:text-emerald-300",
  low: "border-sky-500/40 bg-sky-500/5 text-sky-800 dark:text-sky-300",
  medium: "border-amber-500/40 bg-amber-500/5 text-amber-800 dark:text-amber-300",
  high: "border-red-500/40 bg-red-500/5 text-red-800 dark:text-red-300",
};

const SEVERITY_STYLES: Record<Severity, string> = {
  high: "bg-red-500/15 text-red-700 dark:text-red-300",
  medium: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  low: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
};

export function Checker() {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const { add: saveResult } = useScanHistory();
  const deferred = useDeferredValue(text);
  const tooLong = deferred.length > MAX_CHARS;
  const analysis = useMemo(
    () => (deferred && !tooLong ? analyze(deferred) : null),
    [deferred, tooLong],
  );

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      <div>
        <label htmlFor="text" className="text-sm font-medium">
          Text to check
        </label>
        <textarea
          id="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setFileName(null);
          }}
          spellCheck={false}
          rows={16}
          placeholder="Paste text, a web page's source or a document here"
          className="mt-2 w-full rounded-xl border border-zinc-300 bg-transparent p-3 font-mono text-sm dark:border-zinc-700"
        />
        <PasteButton
          onPaste={(pasted) => {
            setText(pasted);
            setFileName(null);
          }}
        />
        <SamplePicker
          onPick={(sample) => {
            setText(sample.text);
            setFileName(`Example: ${sample.label}`);
          }}
        />
        <div className="mt-3">
          <FileLoader
            onLoad={(content, name) => {
              setText(content);
              setFileName(name);
            }}
          />
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          {fileName ? (fileName.startsWith("Example: ") ? `${fileName}. ` : `Loaded ${fileName}. `) : ""}
          {text.length.toLocaleString()} characters. Checked in your browser only; nothing is sent anywhere.
        </p>
        {analysis && analysis.findings.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-medium">Where they are</h2>
            <p className="mt-1 text-xs text-zinc-500">
              Hidden characters are shown as labelled markers. The small numbers match the findings on the right.
            </p>
            <div className="mt-2">
              <HighlightedText text={deferred} findings={analysis.findings} />
            </div>
          </div>
        )}
        {analysis && analysis.findings.some((f) => f.kind === "invisible" || f.kind === "bidi") && (
          <div className="mt-6">
            <CleanCopyButton text={deferred} />
          </div>
        )}
        {tooLong && (
          <p role="alert" className="mt-2 text-sm text-amber-700 dark:text-amber-300">
            This text is longer than {MAX_CHARS.toLocaleString()} characters, so it is not checked. Paste a shorter part.
          </p>
        )}
      </div>

      <section aria-labelledby="results" aria-live="polite">
        <h2 id="results" className="text-sm font-medium">
          Results
        </h2>
        {!analysis ? (
          <p className="mt-2 rounded-xl border border-dashed border-zinc-300 p-6 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
            Paste some text to see what is hidden in it.
          </p>
        ) : (
          <>
            <div className={`mt-2 rounded-xl border p-4 ${LEVEL_STYLES[analysis.risk.level]}`}>
              <p className="text-lg font-semibold">
                {LEVEL_LABELS[analysis.risk.level]}
                {analysis.findings.length > 0 && (
                  <span className="ml-2 text-sm font-normal">score {analysis.risk.score} of 100</span>
                )}
              </p>
              {analysis.risk.reasons.length > 0 && (
                <p className="mt-1 text-sm">{analysis.risk.reasons.join(". ")}.</p>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                saveResult({
                  source: fileName ?? "Pasted text",
                  length: analysis.length,
                  score: analysis.risk.score,
                  level: analysis.risk.level,
                  findingCount: analysis.findings.length,
                })
              }
              className="mt-3 rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Save this result
            </button>
            <span className="ml-2">
              <ReportButton source={fileName ?? "Pasted text"} analysis={analysis} />
            </span>

            <ol className="mt-4 flex list-none flex-col gap-3">
              {analysis.findings.map((f, i) => (
                <li key={i} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-mono text-xs text-zinc-500">#{i + 1}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${SEVERITY_STYLES[f.severity]}`}>
                      {SEVERITY_LABELS[f.severity]}
                    </span>
                    <span className="font-semibold">{KIND_LABELS[f.kind]}</span>
                    <span className="text-zinc-500">
                      line {f.line}, column {f.column}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{f.message}</p>
                  <code className="mt-2 block overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-zinc-100 p-2 text-xs dark:bg-zinc-900">
                    {f.snippet}
                  </code>
                  {f.hiddenText && (
                    <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                      Hidden text: <q className="font-mono">{f.hiddenText}</q>
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
