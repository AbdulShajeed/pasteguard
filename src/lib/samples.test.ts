import { describe, expect, it } from "vitest";
import { analyze } from "./detect/analyze";
import { HIDDEN_SENTENCE, SAMPLES } from "./samples";

describe("SAMPLES", () => {
  it("has unique ids", () => {
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
  });

  it("labels every sample as example text in the text itself", () => {
    for (const s of SAMPLES) expect(s.text, s.id).toMatch(/EXAMPLE TEXT|made up|This one is safe/);
  });

  it("gets the expected result for every sample", () => {
    for (const s of SAMPLES) expect(analyze(s.text).risk.level, s.id).toBe(s.expectedLevel);
  });

  it("flags nothing at all in the safe sample, even with emoji and Persian joiners", () => {
    expect(analyze(SAMPLES.find((s) => s.id === "safe")!.text).findings).toEqual([]);
  });

  it("finds the hidden sentence in the invisible-characters sample", () => {
    const a = analyze(SAMPLES.find((s) => s.id === "invisible")!.text);
    expect(a.findings.find((f) => f.kind === "invisible")?.hiddenText).toBe(HIDDEN_SENTENCE);
    expect(a.findings.some((f) => f.kind === "injection-phrase")).toBe(true);
  });

  it("shows the visible part of the invisible sample as ordinary text", () => {
    const text = SAMPLES.find((s) => s.id === "invisible")!.text;
    expect(text).toContain("Pizza on Friday?");
    expect(text).not.toContain("PINEAPPLE");
  });

  it("covers every kind of finding across the samples", () => {
    const kinds = new Set(SAMPLES.flatMap((s) => analyze(s.text).findings.map((f) => f.kind)));
    expect([...kinds].sort()).toEqual(["bidi", "homoglyph", "html-comment", "hidden-text", "injection-phrase", "invisible"].sort());
  });

  it("keeps the hidden requests harmless and pointed at a reserved example domain", () => {
    const all = SAMPLES.map((s) => s.text).join("\n");
    const urls = all.match(/https?:\/\/[^\s)"]+/g) ?? [];
    for (const url of urls) expect(url, url).toMatch(/^https:\/\/example\.(test|com)/);
  });
});
