// The toolbar popup: asks the content script in the current tab for the last
// check and shows it. The copied text itself never leaves the tab for this.
import { cleanCopyStatus, type CleanResponse, type LastResponse, type Request } from "./messages";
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
    ($("clean") as HTMLButtonElement).disabled = !response?.result;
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

async function copyClean() {
  const status = $("status");
  try {
    const response = (await ask({ type: "pasteguard:clean" })) as CleanResponse;
    // Write only when something changed, so the original copy is not replaced for nothing.
    if (response.text !== null && response.removed > 0) await navigator.clipboard.writeText(response.text);
    status.textContent = cleanCopyStatus(response);
  } catch {
    status.textContent = "Could not copy the clean text. Try copying again on the page.";
  }
}

$("clean").addEventListener("click", () => void copyClean());
$("options").addEventListener("click", () => void chrome.runtime.openOptionsPage());
void load();
