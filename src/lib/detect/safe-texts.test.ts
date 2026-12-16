import { describe, expect, it } from "vitest";
import { analyze } from "./analyze";
import { SAFE_TEXTS } from "./safe-texts";

const LOW = new Set(["clean", "low"]);

describe("safe-text regression set", () => {
  it("has unique ids and a good spread of everyday texts", () => {
    expect(new Set(SAFE_TEXTS.map((s) => s.id)).size).toBe(SAFE_TEXTS.length);
    expect(SAFE_TEXTS.length).toBeGreaterThanOrEqual(25);
  });

  it.each(SAFE_TEXTS.map((s) => [s.id, s.text]))("%s scores low", (_id, text) => {
    const a = analyze(text);
    expect(LOW.has(a.risk.level), `${a.risk.level} ${a.risk.score}: ${a.findings.map((f) => f.message).join(" | ")}`).toBe(true);
    expect(a.risk.score).toBeLessThan(15);
  });

  it("keeps the sample addresses on reserved example domains", () => {
    const urls = SAFE_TEXTS.flatMap((s) => s.text.match(/https?:\/\/[^\s)"]+/g) ?? []);
    for (const url of urls) expect(url).toMatch(/^https:\/\/example\.(test|com)/);
  });
});
