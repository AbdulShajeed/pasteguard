import { describe, expect, it } from "vitest";
import { assessRisk } from "./score";
import type { Finding, FindingKind, Severity } from "./types";

function finding(kind: FindingKind, severity: Severity, start = 0, end = 1): Finding {
  return { kind, severity, start, end, line: 1, column: start + 1, message: "m", snippet: "s" };
}

describe("assessRisk", () => {
  it("is clean when nothing was found", () => {
    const risk = assessRisk([]);
    expect(risk).toMatchObject({ score: 0, level: "clean", reasons: [] });
  });

  it("calls one high finding high", () => {
    const risk = assessRisk([finding("bidi", "high")]);
    expect(risk.level).toBe("high");
    expect(risk.score).toBe(40);
    expect(risk.reasons).toEqual(["1 high-severity finding"]);
  });

  it("calls one medium finding medium and one low finding low", () => {
    expect(assessRisk([finding("homoglyph", "medium")]).level).toBe("medium");
    expect(assessRisk([finding("invisible", "low")]).level).toBe("low");
  });

  it("counts later findings of the same kind at half weight", () => {
    const risk = assessRisk([
      finding("html-comment", "medium", 0, 5),
      finding("html-comment", "medium", 10, 15),
      finding("html-comment", "medium", 20, 25),
    ]);
    expect(risk.score).toBe(30); // 15 + 7.5 + 7.5
    expect(risk.level).toBe("medium");
  });

  it("does not let many low findings jump past medium too quickly", () => {
    const lows = Array.from({ length: 4 }, (_, i) => finding("invisible", "low", i * 5, i * 5 + 1));
    expect(assessRisk(lows).level).toBe("low");
  });

  it("adds a bonus when hidden text overlaps an instruction phrase", () => {
    const hidden = finding("hidden-text", "medium", 10, 60);
    const phrase = finding("injection-phrase", "medium", 20, 40);
    const risk = assessRisk([hidden, phrase]);
    expect(risk.score).toBe(15 + 15 + 25);
    expect(risk.reasons).toContain("Hidden text contains instructions for an AI model");
  });

  it("gives no bonus when the phrase is somewhere else", () => {
    const risk = assessRisk([finding("hidden-text", "medium", 0, 10), finding("injection-phrase", "high", 50, 70)]);
    expect(risk.score).toBe(55);
    expect(risk.reasons).not.toContain("Hidden text contains instructions for an AI model");
  });

  it("caps the score at 100", () => {
    const risk = assessRisk([
      finding("invisible", "high", 0, 5),
      finding("injection-phrase", "high", 0, 5),
      finding("bidi", "high", 20, 21),
      finding("hidden-text", "high", 30, 40),
      finding("homoglyph", "high", 50, 55),
    ]);
    expect(risk.score).toBe(100);
  });

  it("counts findings by severity", () => {
    const risk = assessRisk([finding("bidi", "high"), finding("invisible", "low", 5, 6), finding("invisible", "low", 8, 9)]);
    expect(risk.counts).toEqual({ high: 1, medium: 0, low: 2 });
    expect(risk.reasons).toEqual(["1 high-severity finding", "2 low-severity findings"]);
  });
});
