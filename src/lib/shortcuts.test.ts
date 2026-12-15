import { describe, expect, it } from "vitest";
import { isTypingTarget, matchShortcut, SHORTCUTS, type ShortcutKeyEvent } from "./shortcuts";

function key(over: Partial<ShortcutKeyEvent>): ShortcutKeyEvent {
  return { key: "", code: "", altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...over };
}

describe("matchShortcut", () => {
  it("maps Alt plus a letter to its action, by physical key", () => {
    expect(matchShortcut(key({ altKey: true, code: "KeyV", key: "v" }))).toBe("paste");
    expect(matchShortcut(key({ altKey: true, code: "KeyC" }))).toBe("clear");
    expect(matchShortcut(key({ altKey: true, code: "KeyS" }))).toBe("save");
    expect(matchShortcut(key({ altKey: true, code: "KeyR" }))).toBe("go-to-results");
    // On macOS Option+V types a different character, but the code is still KeyV.
    expect(matchShortcut(key({ altKey: true, code: "KeyV", key: "√" }))).toBe("paste");
  });

  it("jumps to the text box with / outside a field", () => {
    expect(matchShortcut(key({ key: "/", code: "Slash" }))).toBe("focus-text");
    expect(matchShortcut(key({ key: "/", target: { tagName: "BODY" } }))).toBe("focus-text");
  });

  it("leaves / alone while typing in a field", () => {
    for (const tagName of ["TEXTAREA", "INPUT", "select"]) {
      expect(matchShortcut(key({ key: "/", target: { tagName } })), tagName).toBeNull();
    }
    expect(matchShortcut(key({ key: "/", target: { tagName: "DIV", isContentEditable: true } }))).toBeNull();
  });

  it("still allows Alt shortcuts while typing in the text box", () => {
    expect(matchShortcut(key({ altKey: true, code: "KeyV", target: { tagName: "TEXTAREA" } }))).toBe("paste");
  });

  it("never takes Ctrl or Meta combinations, so normal copy and paste keep working", () => {
    expect(matchShortcut(key({ ctrlKey: true, code: "KeyV", key: "v" }))).toBeNull();
    expect(matchShortcut(key({ metaKey: true, code: "KeyC", key: "c" }))).toBeNull();
    expect(matchShortcut(key({ ctrlKey: true, altKey: true, code: "KeyV" }))).toBeNull();
    expect(matchShortcut(key({ metaKey: true, key: "/" }))).toBeNull();
  });

  it("ignores Alt+Shift combinations, plain letters and other keys", () => {
    expect(matchShortcut(key({ altKey: true, shiftKey: true, code: "KeyV" }))).toBeNull();
    expect(matchShortcut(key({ code: "KeyV", key: "v" }))).toBeNull();
    expect(matchShortcut(key({ altKey: true, code: "KeyZ" }))).toBeNull();
    expect(matchShortcut(key({ key: "?", shiftKey: true }))).toBeNull();
    expect(matchShortcut(key({ key: "Enter" }))).toBeNull();
  });
});

describe("isTypingTarget", () => {
  it("handles missing and odd targets", () => {
    expect(isTypingTarget(null)).toBe(false);
    expect(isTypingTarget(undefined)).toBe(false);
    expect(isTypingTarget("x")).toBe(false);
    expect(isTypingTarget({})).toBe(false);
    expect(isTypingTarget({ tagName: 5 })).toBe(false);
  });
});

describe("SHORTCUTS", () => {
  it("lists every action once, with distinct keys and a description", () => {
    expect(new Set(SHORTCUTS.map((s) => s.action)).size).toBe(SHORTCUTS.length);
    expect(new Set(SHORTCUTS.map((s) => s.keys)).size).toBe(SHORTCUTS.length);
    for (const s of SHORTCUTS) {
      expect(s.description.length, s.action).toBeGreaterThan(5);
      expect(s.aria, s.action).toBe(s.keys.replace(/ \+ /g, "+"));
    }
  });

  it("matches what the list says for each Alt shortcut", () => {
    for (const s of SHORTCUTS.filter((x) => x.keys.startsWith("Alt"))) {
      const letter = s.keys.slice(-1);
      expect(matchShortcut(key({ altKey: true, code: `Key${letter}` })), s.keys).toBe(s.action);
    }
  });
});
