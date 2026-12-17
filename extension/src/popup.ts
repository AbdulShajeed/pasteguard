// The toolbar popup: asks the content script in the current tab for the last
// check and shows it. The copied text itself never leaves the tab for this.
import type { LastResponse, Request } from "./messages";
import { popupView, type PopupView } from "./popup-view";

const $ = (id: string) => document.getElementById(id)!;

function render(view: PopupView) {
  $("result").dataset.level = view.level;
  $("heading").textContent = view.heading;
  $("detail").textContent = view.detail;
  const list = $("findings");
  list.replaceChildren(
    ...view.findings.map((f) => {
      const item = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = f.title;
      const message = document.createElement("span");
      message.textContent = f.message;
      const where = document.createElement("span");
      where.textContent = f.where;
      item.append(title, message, where);
      return item;
    }),
  );
}

async function activeTabId(): Promise<number | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

async function ask(request: Request): Promise<unknown> {
  const tabId = await activeTabId();
  if (tabId === undefined) throw new Error("No active tab");
  return chrome.tabs.sendMessage(tabId, request);
}

async function load() {
  try {
    const response = (await ask({ type: "pasteguard:last" })) as LastResponse | undefined;
    render(popupView(response?.result ?? null, Date.now()));
  } catch {
    // Browser pages, the web store and tabs opened before install have no content script.
    render({
      heading: "PasteGuard can't check this page",
      detail: "Browser pages and the extension store don't allow extensions. If the page was open before you installed PasteGuard, reload it.",
      level: "none",
      findings: [],
    });
  }
}

void load();
