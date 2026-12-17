import { RISK_LEVELS, meetsLevel, type RiskLevel } from "../../src/lib/core";

/** Risk levels a user can pick as the point where warnings start. */
export type WarnLevel = Exclude<RiskLevel, "clean">;

export interface Settings {
  /** Check copies at all. */
  enabled: boolean;
  /** Show the on-page warning from this risk level up. */
  warnFrom: WarnLevel;
  /** Hostnames where copies are not checked. "example.com" also covers its subdomains. */
  skipSites: string[];
}

export const DEFAULT_SETTINGS: Settings = { enabled: true, warnFrom: "medium", skipSites: [] };

export const MAX_SKIP_SITES = 200;

const HOSTNAME = /^(?:\*\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * Turn what a person typed into a bare hostname: "https://Mail.Example.com/inbox"
 * becomes "mail.example.com" and "*.example.com" stays as is. Returns null for
 * anything that is not a hostname.
 */
export function normalizeSite(input: string): string | null {
  let site = input.trim().toLowerCase();
  if (!site) return null;
  site = site.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  site = site.replace(/[/?#].*$/, "").replace(/:\d+$/, "").replace(/^www\./, "").replace(/\.$/, "");
  return HOSTNAME.test(site) ? site : null;
}

/** Split a textarea of sites (one per line, or separated by commas or spaces) into clean, unique hostnames. */
export function parseSiteList(text: string): { sites: string[]; rejected: string[] } {
  const sites: string[] = [];
  const rejected: string[] = [];
  for (const part of text.split(/[\s,]+/)) {
    if (!part) continue;
    const site = normalizeSite(part);
    if (site === null) rejected.push(part);
    else if (!sites.includes(site) && sites.length < MAX_SKIP_SITES) sites.push(site);
  }
  return { sites, rejected };
}

/** True when the page's hostname is on the skip list, counting subdomains. */
export function isSiteSkipped(hostname: string, skipSites: readonly string[]): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  return skipSites.some((entry) => {
    const site = entry.replace(/^\*\./, "");
    return host === site || host.endsWith("." + site);
  });
}

/**
 * Bring stored settings back into shape. Unknown or broken values fall back to
 * the defaults, so an old or hand-edited entry can never break the extension.
 */
export function normalizeSettings(value: unknown): Settings {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const warnFrom = RISK_LEVELS.includes(raw.warnFrom as RiskLevel) && raw.warnFrom !== "clean"
    ? (raw.warnFrom as WarnLevel)
    : DEFAULT_SETTINGS.warnFrom;
  const skipSites: string[] = [];
  if (Array.isArray(raw.skipSites)) {
    // Each stored entry is one site; one with spaces in it is broken and dropped whole.
    for (const entry of raw.skipSites) {
      const site = typeof entry === "string" ? normalizeSite(entry) : null;
      if (site !== null && !skipSites.includes(site) && skipSites.length < MAX_SKIP_SITES) skipSites.push(site);
    }
  }
  return {
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : DEFAULT_SETTINGS.enabled,
    warnFrom,
    skipSites,
  };
}

/** Whether to check a copy on this page at all. */
export function shouldCheck(settings: Settings, hostname: string): boolean {
  return settings.enabled && !isSiteSkipped(hostname, settings.skipSites);
}

/** Whether a result at this level should show the on-page warning. */
export function shouldWarn(settings: Settings, level: RiskLevel): boolean {
  return level !== "clean" && meetsLevel(level, settings.warnFrom);
}
