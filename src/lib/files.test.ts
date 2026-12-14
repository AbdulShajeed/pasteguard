import { describe, expect, it } from "vitest";
import { checkFile, MAX_FILE_BYTES } from "./files";

describe("checkFile", () => {
  it("accepts supported text files", () => {
    for (const name of ["notes.txt", "README.md", "page.html", "old.HTM", "doc.markdown"]) {
      expect(checkFile({ name, size: 1200 }), name).toEqual({ ok: true });
    }
  });

  it("refuses other file types and names the allowed ones", () => {
    const result = checkFile({ name: "photo.png", size: 100 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain(".txt");
  });

  it("refuses a file with no extension", () => {
    expect(checkFile({ name: "Makefile", size: 100 }).ok).toBe(false);
  });

  it("refuses an empty file", () => {
    const result = checkFile({ name: "a.txt", size: 0 });
    expect(result).toEqual({ ok: false, reason: '"a.txt" is empty.' });
  });

  it("accepts a file at the size limit and refuses one over it", () => {
    expect(checkFile({ name: "a.txt", size: MAX_FILE_BYTES }).ok).toBe(true);
    const over = checkFile({ name: "a.txt", size: MAX_FILE_BYTES + 1 });
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.reason).toContain("too large");
  });
});
