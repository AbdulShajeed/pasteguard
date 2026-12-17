// Runs on every page. When you copy text, it is checked on your device with
// the same checks as the PasteGuard site, and a warning appears if the text
// has hidden instructions. Nothing is stored or sent anywhere.
import { CopyChecker, selectedText, watchCopies } from "./copy-check";
import { handleRequest } from "./messages";
import { shouldCheck, shouldWarn } from "./settings";
import { LiveSettings } from "./settings-store";
import { showToast } from "./toast";

// Defaults until the stored settings load, then kept up to date when they change.
const settings = new LiveSettings(chrome.storage.sync, chrome.storage.onChanged);
void settings.start();

const checker = new CopyChecker();

watchCopies({
  target: window,
  readSelection: () => selectedText(document),
  onCopy: (text) => {
    if (!shouldCheck(settings.current, location.hostname)) return;
    const result = checker.check(text);
    if (result && shouldWarn(settings.current, result.summary.level)) showToast(document, result);
  },
});

// Answer the popup from memory.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const response = handleRequest(checker, message, sender, chrome.runtime.id);
  if (response) sendResponse(response);
});

// Forget the last copied text when you leave the page.
window.addEventListener("pagehide", () => checker.forget());
