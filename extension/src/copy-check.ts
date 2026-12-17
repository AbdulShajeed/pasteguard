import { check, type CheckSummary } from "../../src/lib/core";

/** Text longer than this is cut before checking, so a huge copy cannot freeze the page. */
export const MAX_CHECK_LENGTH = 200_000;

export interface CheckResult {
  summary: CheckSummary;
  /** True when the copied text was longer than MAX_CHECK_LENGTH and only the start was checked. */
  truncated: boolean;
  /** When the check ran, in milliseconds since 1970. */
  at: number;
}

/** The parts of a text field the copy check reads. */
interface TextFieldLike {
  tagName: string;
  type?: string;
  value: string;
  selectionStart: number | null;
  selectionEnd: number | null;
}

/** The parts of a document the copy check reads. */
export interface DocumentLike {
  activeElement: unknown;
  getSelection(): { toString(): string } | null;
}

const TEXT_INPUT_TYPES = new Set(["text", "search", "url", "email", "tel", ""]);

function asTextField(el: unknown): TextFieldLike | null {
  if (!el || typeof el !== "object") return null;
  const field = el as Partial<TextFieldLike>;
  const tag = typeof field.tagName === "string" ? field.tagName.toUpperCase() : "";
  if (tag === "TEXTAREA" || (tag === "INPUT" && TEXT_INPUT_TYPES.has((field.type ?? "").toLowerCase()))) {
    if (typeof field.value === "string") return field as TextFieldLike;
  }
  return null;
}

/**
 * The text the user selected: inside a focused text field or textarea (whose
 * selection the page selection does not include), or anywhere on the page.
 */
export function selectedText(doc: DocumentLike): string {
  const field = asTextField(doc.activeElement);
  if (field && field.selectionStart !== null && field.selectionEnd !== null && field.selectionEnd > field.selectionStart) {
    return field.value.slice(field.selectionStart, field.selectionEnd);
  }
  return doc.getSelection()?.toString() ?? "";
}

/** The parts of a copy event the check reads. */
export interface CopyEventLike {
  defaultPrevented: boolean;
  clipboardData: { getData(format: string): string } | null;
}

/**
 * What actually lands on the clipboard. A page can replace the copied text by
 * cancelling the event and calling setData in its own copy handler; this is
 * how some sites slip extra hidden text into a copy, so that text wins.
 * Otherwise the browser copies the selection.
 */
export function copiedText(event: CopyEventLike, selection: string): string {
  if (event.defaultPrevented) {
    const replaced = event.clipboardData?.getData("text/plain") ?? "";
    if (replaced) return replaced;
  }
  return selection;
}

/**
 * Runs the checks on copied text and remembers only the latest result, in
 * memory, for the popup and the clean copy. Nothing is written to storage or
 * sent anywhere, and the text is forgotten when the page closes or forget()
 * is called.
 */
export class CopyChecker {
  private last: { text: string; result: CheckResult } | null = null;

  constructor(private readonly now: () => number = Date.now) {}

  /** Check the text and keep the result. Blank text is ignored and returns null. */
  check(text: string): CheckResult | null {
    if (text.trim() === "") return null;
    const truncated = text.length > MAX_CHECK_LENGTH;
    const checked = truncated ? text.slice(0, MAX_CHECK_LENGTH) : text;
    const result: CheckResult = { summary: check(checked), truncated, at: this.now() };
    this.last = { text: checked, result };
    return result;
  }

  lastResult(): CheckResult | null {
    return this.last?.result ?? null;
  }

  lastText(): string | null {
    return this.last?.text ?? null;
  }

  forget(): void {
    this.last = null;
  }
}

export interface CopyWatcherOptions {
  /** Where to listen, normally window. */
  target: EventTarget;
  /** Reads the current selection, normally selectedText(document). */
  readSelection: () => string;
  /** Called once per copy with the copied text. */
  onCopy: (text: string) => void;
  /** Runs a callback after the event has finished, normally setTimeout. */
  later?: (callback: () => void) => void;
}

/**
 * Listen for copies. The capture listener runs before the page's handlers and
 * reads the selection; the bubbling listener runs after them and can see text
 * a page put on the clipboard itself. If the page stops the event before it
 * bubbles back up, the selection read earlier is checked instead.
 * Returns a function that stops listening.
 */
export function watchCopies({ target, readSelection, onCopy, later = (cb) => setTimeout(cb, 0) }: CopyWatcherOptions): () => void {
  let pending: string | null = null;

  const onCapture = () => {
    const selection = readSelection();
    pending = selection;
    later(() => {
      if (pending === selection && pending !== null) {
        pending = null;
        onCopy(selection);
      }
    });
  };

  const onBubble = (event: Event) => {
    const selection = pending ?? readSelection();
    pending = null;
    onCopy(copiedText(event as unknown as CopyEventLike, selection));
  };

  target.addEventListener("copy", onCapture, true);
  target.addEventListener("copy", onBubble, false);
  return () => {
    target.removeEventListener("copy", onCapture, true);
    target.removeEventListener("copy", onBubble, false);
  };
}
