export type ShortcutAction = "focus-text" | "paste" | "clear" | "save" | "go-to-results";

/** The parts of a keyboard event that matter, so tests can pass a plain object. */
export interface ShortcutKeyEvent {
  key: string;
  code: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  target?: unknown;
}

export interface Shortcut {
  action: ShortcutAction;
  /** How the keys are shown to people, for example "Alt + V". */
  keys: string;
  /** For aria-keyshortcuts. */
  aria: string;
  description: string;
}

export const SHORTCUTS: readonly Shortcut[] = [
  { action: "focus-text", keys: "/", aria: "/", description: "Jump to the text box" },
  { action: "paste", keys: "Alt + V", aria: "Alt+V", description: "Paste from the clipboard" },
  { action: "clear", keys: "Alt + C", aria: "Alt+C", description: "Clear the text" },
  { action: "save", keys: "Alt + S", aria: "Alt+S", description: "Save this result" },
  { action: "go-to-results", keys: "Alt + R", aria: "Alt+R", description: "Move to the results" },
];

const ALT_CODES: Record<string, ShortcutAction> = {
  KeyV: "paste",
  KeyC: "clear",
  KeyS: "save",
  KeyR: "go-to-results",
};

/** True when the key press lands in something people type into, where "/" must stay a normal character. */
export function isTypingTarget(target: unknown): boolean {
  if (typeof target !== "object" || target === null) return false;
  const t = target as { tagName?: unknown; isContentEditable?: unknown };
  if (t.isContentEditable === true) return true;
  return typeof t.tagName === "string" && ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName.toUpperCase());
}

/**
 * Which action a key press asks for, if any. Alt shortcuts use the physical
 * key (so they work on any layout and on macOS, where Option changes the
 * letter). Ctrl or Meta combinations are never taken, which also leaves
 * AltGr (Ctrl + Alt on Windows) free for typing characters.
 */
export function matchShortcut(e: ShortcutKeyEvent): ShortcutAction | null {
  if (e.ctrlKey || e.metaKey) return null;
  if (e.altKey) return e.shiftKey ? null : (ALT_CODES[e.code] ?? null);
  if (e.key === "/" && !e.shiftKey && !isTypingTarget(e.target)) return "focus-text";
  return null;
}
