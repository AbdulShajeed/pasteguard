export type ClipboardResult =
  | { ok: true; text: string }
  | { ok: false; reason: "unsupported" | "denied" | "empty" | "failed"; message: string };

/** The part of the browser clipboard that is used, so tests can pass a stand-in. */
export interface ClipboardReader {
  readText?: () => Promise<string>;
}

const MESSAGES = {
  unsupported: "This browser cannot read the clipboard. Paste into the box with Ctrl+V or ⌘V instead.",
  denied: "Clipboard access was blocked. Allow it for this site in the browser, or paste into the box with Ctrl+V or ⌘V.",
  empty: "The clipboard is empty or holds no text.",
  failed: "Could not read the clipboard. Paste into the box with Ctrl+V or ⌘V instead.",
} as const;

function fail(reason: keyof typeof MESSAGES): ClipboardResult {
  return { ok: false, reason, message: MESSAGES[reason] };
}

/** Read text from the clipboard, turning every way it can go wrong into a plain message. Nothing is sent anywhere. */
export async function readClipboardText(clipboard: ClipboardReader | undefined): Promise<ClipboardResult> {
  if (!clipboard || typeof clipboard.readText !== "function") return fail("unsupported");
  try {
    const text = await clipboard.readText();
    return text.length === 0 ? fail("empty") : { ok: true, text };
  } catch (e) {
    const name = e instanceof Error ? e.name : "";
    return fail(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "failed");
  }
}

/** Short confirmation shown after pasting. */
export function pastedMessage(length: number): string {
  return `Pasted ${length.toLocaleString("en-US")} character${length === 1 ? "" : "s"} from the clipboard.`;
}
