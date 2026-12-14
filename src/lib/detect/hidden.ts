import { createFinding } from "./finding";
import type { Finding, Severity } from "./types";

const COMMENT = /<!--([\s\S]*?)-->/g;
const TAG = /<([a-zA-Z][\w-]*)((?:\s[^<>]*)?)>/g;
const MARKDOWN_COMMENT = /^[ \t]*\[(?:\/\/|comment|#)\]:[ \t]*(?:#|<>)[ \t]*(?:\((.*)\)|"(.*)"|'(.*)')[ \t]*$/gim;
const MAX_TEXT = 200;
/** Tags whose content is never shown as page text anyway. */
const NOT_VISIBLE_ANYWAY = new Set(["script", "style", "meta", "link", "title", "head", "template", "noscript", "option", "br", "img", "hr", "input"]);

function clip(s: string): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > MAX_TEXT ? t.slice(0, MAX_TEXT) + "…" : t;
}

function commentSeverity(content: string): Severity {
  return content.trim().length < 25 ? "low" : "medium";
}

function isZeroSize(value: string): boolean {
  const v = value.trim();
  if (/^0*\.?0+(px|pt|em|rem|%|vw|vh)?$/.test(v)) return true;
  const px = /^(\d*\.?\d+)px$/.exec(v);
  return px !== null && Number(px[1]) <= 2;
}

function isWhite(value: string): boolean {
  const v = value.trim().replace(/\s+/g, "");
  return (
    v === "white" ||
    v === "#fff" ||
    v === "#ffffff" ||
    /^rgba?\(255,255,255(,[\d.]+)?\)$/.test(v)
  );
}

interface Reason {
  label: string;
  /** True for tricks that only make sense to hide text from a person. */
  sneaky: boolean;
}

function parseStyle(style: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const decl of style.split(";")) {
    const i = decl.indexOf(":");
    if (i > 0) map.set(decl.slice(0, i).trim().toLowerCase(), decl.slice(i + 1).replace(/!important/i, "").trim().toLowerCase());
  }
  return map;
}

function hidingReasons(tagName: string, attrs: string): Reason[] {
  const reasons: Reason[] = [];
  if (tagName === "input" && /type\s*=\s*["']?hidden/i.test(attrs)) return reasons;
  if (/(?:^|\s)hidden(?:\s|=|$)/i.test(attrs)) {
    reasons.push({ label: "the hidden attribute", sneaky: false });
  }
  const styleMatch = /style\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
  if (!styleMatch) return reasons;
  const style = parseStyle(styleMatch[1] ?? styleMatch[2] ?? "");

  if (style.get("display") === "none") reasons.push({ label: "display: none", sneaky: false });
  if (style.get("visibility") === "hidden") reasons.push({ label: "visibility: hidden", sneaky: false });
  const fontSize = style.get("font-size");
  if (fontSize !== undefined && isZeroSize(fontSize)) reasons.push({ label: "a font size of zero or almost zero", sneaky: true });
  const opacity = style.get("opacity");
  if (opacity !== undefined && /^0*\.?0+$/.test(opacity)) reasons.push({ label: "opacity: 0", sneaky: true });
  const color = style.get("color");
  if (color !== undefined && isWhite(color)) reasons.push({ label: "white text", sneaky: true });
  const offscreen = ["left", "top", "text-indent"].some((p) => {
    const v = /^(-\d+)(px|em|rem)?$/.exec(style.get(p) ?? "");
    return v !== null && Number(v[1]) <= -999;
  });
  if (offscreen) reasons.push({ label: "a position far off screen", sneaky: true });
  return reasons;
}

/** Find HTML and Markdown comments, and text that is styled so a reader cannot see it. */
export function detectHiddenMarkup(text: string): Finding[] {
  const findings: Finding[] = [];
  const commentRanges: [number, number][] = [];

  for (const m of text.matchAll(COMMENT)) {
    const content = m[1];
    const start = m.index;
    const end = start + m[0].length;
    commentRanges.push([start, end]);
    if (content.trim() === "") continue;
    findings.push(
      createFinding(text, {
        kind: "html-comment",
        severity: commentSeverity(content),
        start,
        end,
        message: "An HTML comment. It is not shown on a rendered page, but it is copied along with the text and an AI model can read it.",
        hiddenText: clip(content),
      }),
    );
  }

  for (const m of text.matchAll(MARKDOWN_COMMENT)) {
    const content = m[1] ?? m[2] ?? m[3] ?? "";
    if (content.trim() === "") continue;
    findings.push(
      createFinding(text, {
        kind: "html-comment",
        severity: commentSeverity(content),
        start: m.index,
        end: m.index + m[0].length,
        message: "A Markdown comment (a link reference that is never shown). It does not appear when the Markdown is rendered, but it is part of the text.",
        hiddenText: clip(content),
      }),
    );
  }

  for (const m of text.matchAll(TAG)) {
    const start = m.index;
    if (commentRanges.some(([a, b]) => start >= a && start < b)) continue;
    const tagName = m[1].toLowerCase();
    if (NOT_VISIBLE_ANYWAY.has(tagName)) continue;
    const reasons = hidingReasons(tagName, m[2]);
    if (reasons.length === 0) continue;

    const tagEnd = start + m[0].length;
    const nextTag = text.indexOf("<", tagEnd);
    const textEnd = nextTag === -1 ? text.length : nextTag;
    const inner = clip(text.slice(tagEnd, textEnd));
    const sneaky = reasons.some((r) => r.sneaky);
    const severity: Severity = inner === "" ? "low" : sneaky ? "high" : "medium";
    const why = reasons.map((r) => r.label).join(" and ");
    const message =
      inner === ""
        ? `An element hidden with ${why}. It has no text of its own.`
        : `Text hidden with ${why}. A reader cannot see it, but it is copied along and an AI model can read it.`;

    findings.push(
      createFinding(text, {
        kind: "hidden-text",
        severity,
        start,
        end: textEnd,
        message,
        ...(inner ? { hiddenText: inner } : {}),
      }),
    );
  }

  return findings.sort((a, b) => a.start - b.start);
}
