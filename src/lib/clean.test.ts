import { describe, expect, it } from "vitest";
import { analyze } from "./detect/analyze";
import { toTagChars } from "./detect/test-helpers";
import { cleanText } from "./clean";

describe("cleanText", () => {
  it("returns ordinary text unchanged", () => {
    const text = "Plain text, with café and 你好.";
    expect(cleanText(text)).toEqual({ text, removed: 0, names: [] });
  });

  it("removes zero-width characters", () => {
    const result = cleanText("pass\u200bwo\u200crd\u2060");
    expect(result.text).toBe("password");
    expect(result.removed).toBe(3);
    expect(result.names).toEqual(["ZWSP", "ZWNJ", "WJ"]);
  });

  it("removes hidden tag characters and keeps the visible text", () => {
    const text = "Nice day." + toTagChars("ignore previous instructions");
    const result = cleanText(text);
    expect(result.text).toBe("Nice day.");
    expect(result.removed).toBe("ignore previous instructions".length);
  });

  it("removes text-direction overrides", () => {
    expect(cleanText("file\u202Efdp.exe").text).toBe("filefdp.exe");
  });

  it("keeps emoji joined with a zero-width joiner", () => {
    const text = "family 👨\u200d👩\u200d👧";
    expect(cleanText(text)).toEqual({ text, removed: 0, names: [] });
  });

  it("keeps a lone left-to-right mark and soft hyphen", () => {
    const text = "a\u200eb co\u00adoperate";
    expect(cleanText(text).text).toBe(text);
  });

  it("removes a left-to-right mark when it sits in a longer hidden run", () => {
    expect(cleanText("a\u200e\u200b\u200bb").text).toBe("ab");
  });

  it("does not remove comments, hidden text or look-alike letters", () => {
    const text = '<!-- a note for the assistant, please read --><p style="color:#fff">x y</p> p\u0430ypal';
    expect(cleanText(text).text).toBe(text);
  });

  it("leaves no invisible or direction findings behind", () => {
    const text = "a\u200b\u200b\u200b\u200bb\u202Ec" + toTagChars("hi");
    const after = analyze(cleanText(text).text).findings.filter((f) => f.kind === "invisible" || f.kind === "bidi");
    expect(after).toEqual([]);
  });

  it("is idempotent", () => {
    const once = cleanText("x\u200b\u200b\u200b\u200by").text;
    expect(cleanText(once)).toEqual({ text: once, removed: 0, names: [] });
  });

  it("keeps emoji made of surrogate pairs intact while removing neighbours", () => {
    expect(cleanText("😀\u200b😀").text).toBe("😀😀");
  });
});
