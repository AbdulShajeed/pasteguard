"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { CleanCopyButton } from "@/components/clean-copy-button";
import { ReportButton } from "@/components/report-button";
import { SamplePicker } from "@/components/sample-picker";
import { useScanHistory } from "@/lib/history/browser";
import { FileLoader } from "@/components/file-loader";
import { PasteButton } from "@/components/paste-button";
import { ShortcutHelp } from "@/components/shortcut-help";
import { describeResult } from "@/lib/announce";
import { pastedMessage, readClipboardText } from "@/lib/clipboard";
import { matchShortcut, SHORTCUTS, type ShortcutAction } from "@/lib/shortcuts";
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
  const [pasteMessage, setPasteMessage] = useState<string | null>(null);
  const [pasteFailed, setPasteFailed] = useState(false);
  const [note, setNote] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const resultsRef = useRef<HTMLHeadingElement>(null);
  const { add: saveResult } = useScanHistory();
  const deferred = useDeferredValue(text);
  const tooLong = deferred.length > MAX_CHARS;
  const analysis = useMemo(
    () => (deferred && !tooLong ? analyze(deferred) : null),
    [deferred, tooLong],
  );
  const source = fileName ?? "Pasted text";

  async function pasteFromClipboard() {
    const result = await readClipboardText(typeof navigator === "undefined" ? undefined : navigator.clipboard);
    if (result.ok) {
      setText(result.text);
      setFileName(null);
      setPasteFailed(false);
      setPasteMessage(pastedMessage(result.text.length));
    } else {
      setPasteFailed(true);
      setPasteMessage(result.message);
    }
  }

  function clearText() {
    setText("");
    setFileName(null);
    setNote("Text cleared.");
    textRef.current?.focus();
  }

  function saveCurrent() {
    if (!analysis) {
      setNote("There is no result to save yet.");
      return;
    }
    saveResult({
      source,
      length: analysis.length,
      score: analysis.risk.score,
      level: analysis.risk.level,
      findingCount: analysis.findings.length,
    });
    setNote("Result saved to the history on this page.");
  }

  // Keyboard shortcuts. The handlers are kept in a ref so the listener is added only once.
  const handlers = useRef<Record<ShortcutAction, () => void>>(null);
  useEffect(() => {
    handlers.current = {
      "focus-text": () => textRef.current?.focus(),
      paste: () => void pasteFromClipboard(),
      clear: clearText,
      save: saveCurrent,
      "go-to-results": () => resultsRef.current?.focus(),
    };
  });
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const action = matchShortcut(e);
      if (!action) return;
      e.preventDefault();
      handlers.current?.[action]();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      <div>
        <label htmlFor="text" className="text-sm font-medium">
          Text to check
        </label>
        <textarea
          id="text"
          ref={textRef}
          aria-describedby="text-help"
          aria-keyshortcuts="/"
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
        <div className="flex flex-wrap items-start gap-x-3">
          <PasteButton onClick={() => void pasteFromClipboard()} message={pasteMessage} failed={pasteFailed} />
          {text.length > 0 && (
            <div className="mt-3">
              <button
                type="button"
                onClick={clearText}
                aria-keyshortcuts={SHORTCUTS.find((s) => s.action === "clear")!.aria}
                className="rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                Clear text
              </button>
            </div>
          )}
        </div>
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
        <p id="text-help" className="mt-2 text-xs text-zinc-500">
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
        <ShortcutHelp />
        {tooLong && (
          <p role="alert" className="mt-2 text-sm text-amber-700 dark:text-amber-300">
            This text is longer than {MAX_CHARS.toLocaleString()} characters, so it is not checked. Paste a shorter part.
          </p>
        )}
      </div>

      <section aria-labelledby="results">
        <p role="status" className="sr-only">
          {describeResult(analysis, tooLong)}
        </p>
        <p role="status" className="sr-only">
          {note}
        </p>
        <h2 id="results" ref={resultsRef} tabIndex={-1} className="text-sm font-medium outline-offset-4">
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
              onClick={saveCurrent}
              aria-keyshortcuts={SHORTCUTS.find((s) => s.action === "save")!.aria}
              className="mt-3 rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Save this result
            </button>
            <span className="ml-2">
              <ReportButton source={source} analysis={analysis} />
            </span>

            <ol aria-label="Findings" className="mt-4 flex list-none flex-col gap-3">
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
