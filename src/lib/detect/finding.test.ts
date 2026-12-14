import { describe, expect, it } from "vitest";
import { visualizeText } from "./chars";
import { createFinding, locate } from "./finding";

describe("locate", () => {
  it("gives line 1 column 1 at the start", () => {
    expect(locate("hello", 0)).toEqual({ line: 1, column: 1 });
  });

  it("counts columns within a line", () => {
    expect(locate("hello", 3)).toEqual({ line: 1, column: 4 });
  });

  it("counts lines and resets the column", () => {
    expect(locate("ab\ncd\nef", 7)).toEqual({ line: 3, column: 2 });
  });

  it("clamps an index past the end", () => {
    expect(locate("ab", 50)).toEqual({ line: 1, column: 3 });
  });
});

describe("visualizeText", () => {
  it("shows invisible characters as named markers", () => {
    expect(visualizeText("a\u200bb")).toBe("a⟦ZWSP⟧b");
  });

  it("shows line breaks as an arrow and drops carriage returns", () => {
    expect(visualizeText("a\r\nb")).toBe("a↵b");
  });

  it("leaves ordinary text alone", () => {
    expect(visualizeText("héllo wörld")).toBe("héllo wörld");
  });
});

describe("createFinding", () => {
  it("adds position and a safe snippet", () => {
    const text = "line one\nsee\u200bme";
    const f = createFinding(text, {
      kind: "invisible",
      severity: "medium",
      start: 12,
      end: 13,
      message: "test",
    });
    expect(f.line).toBe(2);
    expect(f.column).toBe(4);
    expect(f.snippet).toBe("line one↵see⟦ZWSP⟧me");
  });

  it("shortens a very long match in the snippet", () => {
    const text = "x".repeat(300);
    const f = createFinding(text, { kind: "hidden-text", severity: "low", start: 0, end: 300, message: "m" });
    expect(f.snippet.length).toBeLessThan(150);
    expect(f.snippet).toContain("…");
  });
});
