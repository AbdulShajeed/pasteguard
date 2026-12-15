import { describe, expect, it } from "vitest";
import { pastedMessage, readClipboardText } from "./clipboard";

function failing(name: string) {
  return {
    readText: async () => {
      const e = new Error("nope");
      e.name = name;
      throw e;
    },
  };
}

describe("readClipboardText", () => {
  it("returns the text, unchanged, including invisible characters", async () => {
    const text = "hello\u200b world\n";
    expect(await readClipboardText({ readText: async () => text })).toEqual({ ok: true, text });
  });

  it("says so when there is no clipboard or no readText", async () => {
    for (const c of [undefined, {}, { readText: "x" as never }]) {
      const r = await readClipboardText(c);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.reason).toBe("unsupported");
        expect(r.message).toContain("Ctrl+V");
      }
    }
  });

  it("reports an empty clipboard", async () => {
    const r = await readClipboardText({ readText: async () => "" });
    expect(r).toMatchObject({ ok: false, reason: "empty" });
  });

  it("reports a blocked clipboard when permission is denied", async () => {
    expect(await readClipboardText(failing("NotAllowedError"))).toMatchObject({ ok: false, reason: "denied" });
    expect(await readClipboardText(failing("SecurityError"))).toMatchObject({ ok: false, reason: "denied" });
  });

  it("reports any other failure, and non-Error throws, as a failure", async () => {
    expect(await readClipboardText(failing("AbortError"))).toMatchObject({ ok: false, reason: "failed" });
    const r = await readClipboardText({
      readText: () => {
        throw "boom";
      },
    });
    expect(r).toMatchObject({ ok: false, reason: "failed" });
  });
});

describe("pastedMessage", () => {
  it("counts characters and handles one", () => {
    expect(pastedMessage(1)).toBe("Pasted 1 character from the clipboard.");
    expect(pastedMessage(12345)).toBe("Pasted 12,345 characters from the clipboard.");
  });
});
