import { cleanText } from "../../src/lib/core";
import type { CheckResult, CopyChecker } from "./copy-check";

/** Messages the popup sends to the content script in the current tab. */
export type Request = { type: "pasteguard:last" } | { type: "pasteguard:clean" };

export interface LastResponse {
  result: CheckResult | null;
}

export interface CleanResponse {
  /** The last copied text with hidden characters taken out, or null if nothing was copied. */
  text: string | null;
  removed: number;
  names: string[];
}

export type Response = LastResponse | CleanResponse;

export function isRequest(message: unknown): message is Request {
  if (!message || typeof message !== "object") return false;
  const type = (message as { type?: unknown }).type;
  return type === "pasteguard:last" || type === "pasteguard:clean";
}

/**
 * Answer a popup request from the in-memory checker. Only messages from this
 * extension are answered; anything else gets undefined.
 */
export function handleRequest(
  checker: CopyChecker,
  message: unknown,
  sender: { id?: string },
  extensionId: string,
): Response | undefined {
  if (sender.id !== extensionId || !isRequest(message)) return undefined;
  if (message.type === "pasteguard:last") return { result: checker.lastResult() };
  const text = checker.lastText();
  if (text === null) return { text: null, removed: 0, names: [] };
  const cleaned = cleanText(text);
  return { text: cleaned.text, removed: cleaned.removed, names: cleaned.names };
}

/** The line the popup shows after a clean copy. */
export function cleanCopyStatus(response: CleanResponse): string {
  if (response.text === null) return "Nothing has been copied on this page yet.";
  if (response.removed === 0) return "No hidden characters to take out, so the clipboard was left as it is.";
  const names = response.names.slice(0, 4).join(", ") + (response.names.length > 4 ? ", …" : "");
  return `Copied clean text. Took out ${response.removed} hidden character${response.removed === 1 ? "" : "s"} (${names}). Hidden comments, look-alike letters and visible instructions are left in, so read it before you paste.`;
}
