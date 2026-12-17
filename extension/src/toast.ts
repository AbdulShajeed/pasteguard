import type { CheckResult } from "./copy-check";

export interface ToastContent {
  title: string;
  lines: string[];
  footer: string;
}

/** How many findings the warning lists before it says "and N more". */
export const TOAST_FINDINGS = 3;

/** The words of the warning, kept apart from the DOM so they can be tested. */
export function toastContent(result: CheckResult): ToastContent {
  const { summary } = result;
  const lines = summary.findings.slice(0, TOAST_FINDINGS).map((f) => `${f.label}: ${f.message}`);
  const more = summary.total - lines.length;
  if (more > 0) lines.push(`and ${more} more`);
  const parts = ["Open the PasteGuard button in the toolbar for details or a clean copy."];
  if (result.truncated) parts.unshift("Only the start of this long copy was checked.");
  return {
    title: `PasteGuard: ${summary.levelLabel.toLowerCase()} in the text you copied`,
    lines,
    footer: parts.join(" "),
  };
}

const STYLE = `
:host { all: initial; }
.toast {
  position: fixed; z-index: 2147483647; right: 16px; bottom: 16px; max-width: 380px;
  box-sizing: border-box; padding: 12px 14px; border-radius: 10px;
  font: 13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
  color: #1c1917; background: #fff; border: 1px solid #e7e5e4; border-left: 4px solid #d97706;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.18);
}
.toast[data-level="high"] { border-left-color: #dc2626; }
.title { font-weight: 600; margin: 0 24px 6px 0; }
ul { margin: 0 0 6px; padding-left: 18px; }
li { margin: 2px 0; overflow-wrap: anywhere; }
.footer { margin: 0; color: #57534e; font-size: 12px; }
button {
  position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; border: 0; border-radius: 6px;
  background: transparent; color: #57534e; font: 16px/1 system-ui, sans-serif; cursor: pointer;
}
button:hover, button:focus-visible { background: #f5f5f4; outline: 2px solid #a8a29e; }
@media (prefers-color-scheme: dark) {
  .toast { color: #f5f5f4; background: #1c1917; border-color: #44403c; }
  .footer, button { color: #d6d3d1; }
  button:hover, button:focus-visible { background: #292524; }
}
`;

const HOST_ID = "pasteguard-warning";

/**
 * Show the warning in the corner of the page. It lives in a closed shadow root
 * so the page's styles cannot change it, and every piece of text is set with
 * textContent, never as HTML, because findings can quote words from the copy.
 * It hides itself after `timeoutMs` unless the pointer is over it.
 * Returns a function that removes it.
 */
export function showToast(doc: Document, result: CheckResult, timeoutMs = 9000): () => void {
  doc.getElementById(HOST_ID)?.remove();
  const content = toastContent(result);

  const host = doc.createElement("div");
  host.id = HOST_ID;
  const root = host.attachShadow({ mode: "closed" });
  const style = doc.createElement("style");
  style.textContent = STYLE;

  const box = doc.createElement("div");
  box.className = "toast";
  box.dataset.level = result.summary.level;
  box.setAttribute("role", "alert");

  const title = doc.createElement("p");
  title.className = "title";
  title.textContent = content.title;
  const list = doc.createElement("ul");
  for (const line of content.lines) {
    const item = doc.createElement("li");
    item.textContent = line;
    list.append(item);
  }
  const footer = doc.createElement("p");
  footer.className = "footer";
  footer.textContent = content.footer;
  const close = doc.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "Dismiss PasteGuard warning");

  box.append(title, list, footer, close);
  root.append(style, box);
  (doc.body ?? doc.documentElement).append(host);

  let timer: ReturnType<typeof setTimeout> | undefined;
  const remove = () => {
    clearTimeout(timer);
    host.remove();
  };
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(remove, timeoutMs);
  };
  close.addEventListener("click", remove);
  box.addEventListener("mouseenter", () => clearTimeout(timer));
  box.addEventListener("mouseleave", arm);
  box.addEventListener("keydown", (e) => {
    if (e.key === "Escape") remove();
  });
  arm();
  return remove;
}
