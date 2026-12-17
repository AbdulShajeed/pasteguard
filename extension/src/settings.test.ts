import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  MAX_SKIP_SITES,
  isSiteSkipped,
  normalizeSettings,
  normalizeSite,
  parseSiteList,
  shouldCheck,
  shouldWarn,
} from "./settings";

describe("site names", () => {
  it("reduces URLs and typed names to a bare hostname", () => {
    expect(normalizeSite("https://Mail.Example.com/inbox?x=1")).toBe("mail.example.com");
    expect(normalizeSite("  www.example.com.  ")).toBe("example.com");
    expect(normalizeSite("localhost:3000")).toBe("localhost");
    expect(normalizeSite("*.example.com")).toBe("*.example.com");
  });

  it("rejects things that are not hostnames", () => {
    for (const bad of ["", "   ", "not a site", "exa_mple.com", "-bad.com", "a..b", "https://"]) {
      expect(normalizeSite(bad), bad).toBeNull();
    }
  });

  it("parses a list, dropping duplicates and keeping what was rejected", () => {
    const { sites, rejected } = parseSiteList("example.com\nhttps://example.com/x, docs.dev  bad_site\n\n");
    expect(sites).toEqual(["example.com", "docs.dev"]);
    expect(rejected).toEqual(["bad_site"]);
  });

  it("caps the list length", () => {
    const many = Array.from({ length: MAX_SKIP_SITES + 20 }, (_, i) => `site${i}.com`).join("\n");
    expect(parseSiteList(many).sites).toHaveLength(MAX_SKIP_SITES);
  });

  it("matches a site and its subdomains, but not look-alike names", () => {
    const list = ["example.com", "*.docs.dev"];
    expect(isSiteSkipped("example.com", list)).toBe(true);
    expect(isSiteSkipped("www.example.com", list)).toBe(true);
    expect(isSiteSkipped("mail.EXAMPLE.com", list)).toBe(true);
    expect(isSiteSkipped("api.docs.dev", list)).toBe(true);
    expect(isSiteSkipped("notexample.com", list)).toBe(false);
    expect(isSiteSkipped("example.com.evil.net", list)).toBe(false);
    expect(isSiteSkipped("other.org", [])).toBe(false);
  });
});

describe("settings", () => {
  it("falls back to the defaults for missing or broken values", () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings("junk")).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ enabled: "yes", warnFrom: "extreme", skipSites: "example.com" })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ warnFrom: "clean" }).warnFrom).toBe("medium");
  });

  it("keeps valid values and cleans the site list", () => {
    expect(normalizeSettings({ enabled: false, warnFrom: "high", skipSites: ["HTTPS://A.com/x", 5, "a.com", "b.org"] })).toEqual({
      enabled: false,
      warnFrom: "high",
      skipSites: ["a.com", "b.org"],
    });
  });

  it("drops unknown keys", () => {
    expect(Object.keys(normalizeSettings({ enabled: true, lastText: "secret" })).sort()).toEqual(["enabled", "skipSites", "warnFrom"]);
  });

  it("decides whether to check and whether to warn", () => {
    const s = { enabled: true, warnFrom: "medium" as const, skipSites: ["skip.me"] };
    expect(shouldCheck(s, "example.com")).toBe(true);
    expect(shouldCheck(s, "a.skip.me")).toBe(false);
    expect(shouldCheck({ ...s, enabled: false }, "example.com")).toBe(false);
    expect(shouldWarn(s, "high")).toBe(true);
    expect(shouldWarn(s, "medium")).toBe(true);
    expect(shouldWarn(s, "low")).toBe(false);
    expect(shouldWarn({ ...s, warnFrom: "low" }, "low")).toBe(true);
    expect(shouldWarn({ ...s, warnFrom: "low" }, "clean")).toBe(false);
    expect(shouldWarn({ ...s, warnFrom: "high" }, "medium")).toBe(false);
  });
});
