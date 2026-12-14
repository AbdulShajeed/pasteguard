import { describe, expect, it } from "vitest";
import { detectBidi } from "./bidi";

describe("detectBidi", () => {
  it("finds nothing in ordinary text, including Arabic and Hebrew", () => {
    expect(detectBidi("hello שלום مرحبا")).toEqual([]);
  });

  it("flags a right-to-left override as high", () => {
    const [f] = detectBidi("file\u202Efdp.exe");
    expect(f.kind).toBe("bidi");
    expect(f.severity).toBe("high");
    expect(f.start).toBe(4);
    expect(f.message).toContain("RLO");
  });

  it("flags a left-to-right override as high", () => {
    expect(detectBidi("a\u202Db")[0].severity).toBe("high");
  });

  it("flags embeddings and isolates as medium", () => {
    expect(detectBidi("a\u202Bb")[0].severity).toBe("medium");
    expect(detectBidi("a\u2067b")[0].severity).toBe("medium");
  });

  it("treats a lone closing character as low", () => {
    expect(detectBidi("a\u202Cb")[0].severity).toBe("low");
    expect(detectBidi("a\u2069b")[0].severity).toBe("low");
  });

  it("groups a neighbouring pair into one finding and takes the highest severity", () => {
    const findings = detectBidi("x\u2067\u202Ey");
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("high");
    expect(findings[0].message).toContain("2 text-direction control characters");
  });

  it("gives line and column", () => {
    const [f] = detectBidi("one\ntwo\u202E");
    expect(f.line).toBe(2);
    expect(f.column).toBe(4);
  });
});
