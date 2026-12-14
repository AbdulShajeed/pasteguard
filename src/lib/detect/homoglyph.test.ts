import { describe, expect, it } from "vitest";
import { detectHomoglyphs } from "./homoglyph";

describe("detectHomoglyphs", () => {
  it("finds nothing in plain English", () => {
    expect(detectHomoglyphs("Please reset my password at paypal.com")).toEqual([]);
  });

  it("finds nothing in a normal Russian or Greek sentence", () => {
    expect(detectHomoglyphs("Привет, как дела? Καλημέρα κόσμε")).toEqual([]);
  });

  it("flags a Cyrillic letter inside a Latin word", () => {
    const word = "p\u0430ypal"; // Cyrillic "а"
    const text = `log in to ${word} now`;
    const [f] = detectHomoglyphs(text);
    expect(f.kind).toBe("homoglyph");
    expect(f.severity).toBe("medium");
    expect(text.slice(f.start, f.end)).toBe(word);
    expect(f.message).toContain("U+0430");
    expect(f.message).toContain("Cyrillic");
    expect(f.message).toContain('looks like "a"');
  });

  it("flags a Greek letter inside a Latin word", () => {
    const [f] = detectHomoglyphs("g\u03bfogle"); // Greek omicron
    expect(f.message).toContain("Greek");
  });

  it("reports one finding per word and counts extra look-alikes", () => {
    const findings = detectHomoglyphs("\u0430\u0435\u043e\u0440\u0441 abc ok");
    // all-Cyrillic word has no real Latin letters, so it is not flagged
    expect(findings).toEqual([]);
    const mixed = detectHomoglyphs("s\u0430\u0435\u043e\u0440 ok");
    expect(mixed).toHaveLength(1);
    expect(mixed[0].message).toContain("and 1 more");
  });

  it("flags full-width letters mixed with normal ones", () => {
    const [f] = detectHomoglyphs("ign\uFF4Fre this");
    expect(f.message).toContain("full-width");
    expect(f.message).toContain('"ignore"');
  });

  it("does not flag a word that is wholly full-width", () => {
    expect(detectHomoglyphs("\uFF48\uFF45\uFF4C\uFF4C\uFF4F")).toEqual([]);
  });

  it("flags styled math letters and shows the plain reading", () => {
    const styled = String.fromCodePoint(0x1d422, 0x1d420, 0x1d427, 0x1d428, 0x1d42b, 0x1d41e); // "ignore" in bold
    const [f] = detectHomoglyphs(`please ${styled} that`);
    expect(f.message).toContain("styled math letters");
    expect(f.message).toContain('"ignore"');
  });

  it("uses UTF-16 positions after an emoji", () => {
    const text = "😀 p\u0430ypal";
    const [f] = detectHomoglyphs(text);
    expect(text.slice(f.start, f.end)).toBe("p\u0430ypal");
  });
});
