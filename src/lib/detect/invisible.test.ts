import { describe, expect, it } from "vitest";
import { detectInvisible } from "./invisible";
import { toTagChars } from "./test-helpers";

describe("detectInvisible", () => {
  it("finds nothing in ordinary text", () => {
    expect(detectInvisible("Hello, world! Héllo wörld 你好")).toEqual([]);
  });

  it("flags a single zero-width space as medium", () => {
    const [f] = detectInvisible("pass\u200bword");
    expect(f.kind).toBe("invisible");
    expect(f.severity).toBe("medium");
    expect(f.start).toBe(4);
    expect(f.end).toBe(5);
    expect(f.message).toContain("ZWSP");
  });

  it("treats a lone left-to-right mark or soft hyphen as low", () => {
    expect(detectInvisible("a\u200eb")[0].severity).toBe("low");
    expect(detectInvisible("co\u00adoperate")[0].severity).toBe("low");
  });

  it("groups neighbouring characters into one finding", () => {
    const findings = detectInvisible("a\u200b\u200c\u200bb");
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("medium");
    expect(findings[0].message).toContain("3 invisible characters");
  });

  it("treats a run of four or more as high", () => {
    const [f] = detectInvisible("x\u200b\u200b\u200c\u200cy");
    expect(f.severity).toBe("high");
    expect(f.message).toContain("encode a hidden message");
  });

  it("reports separate runs separately", () => {
    expect(detectInvisible("a\u200bb c\u2060d")).toHaveLength(2);
  });

  it("decodes Unicode tag characters and marks them high", () => {
    const secret = "do the thing";
    const text = "Nice weather today." + toTagChars(secret);
    const [f] = detectInvisible(text);
    expect(f.severity).toBe("high");
    expect(f.hiddenText).toBe(secret);
    expect(f.message).toContain(secret);
    expect(f.start).toBe("Nice weather today.".length);
  });

  it("ignores a byte order mark at the very start only", () => {
    expect(detectInvisible("\ufeffhello")).toEqual([]);
    expect(detectInvisible("hello\ufeff")).toHaveLength(1);
  });

  it("ignores a zero-width joiner inside an emoji sequence", () => {
    expect(detectInvisible("👨\u200d👩\u200d👧")).toEqual([]);
  });

  it("ignores joiners between letters of a non-Latin script", () => {
    expect(detectInvisible("می\u200cخواهم")).toEqual([]);
  });

  it("still flags a joiner between Latin letters", () => {
    expect(detectInvisible("ab\u200dcd")).toHaveLength(1);
  });

  it("gives the right line and column", () => {
    const [f] = detectInvisible("first\nsecond\u200b");
    expect(f.line).toBe(2);
    expect(f.column).toBe(7);
  });

  it("uses UTF-16 positions when emoji come first", () => {
    const text = "😀\u200b";
    const [f] = detectInvisible(text);
    expect(f.start).toBe(2);
    expect(text.slice(f.start, f.end)).toBe("\u200b");
  });
});
