// Runs on every page. When you copy text, it is checked on your device with
// the same checks as the PasteGuard site, and a warning appears if the text
// has hidden instructions. Nothing is stored or sent anywhere.
import { meetsLevel } from "../../src/lib/core";
import { CopyChecker, selectedText, watchCopies } from "./copy-check";
import { showToast } from "./toast";

/** Warn from this risk level up. */
const WARN_FROM = "medium";

const checker = new CopyChecker();

watchCopies({
  target: window,
  readSelection: () => selectedText(document),
  onCopy: (text) => {
    const result = checker.check(text);
    if (result && meetsLevel(result.summary.level, WARN_FROM)) showToast(document, result);
  },
});

// Forget the last copied text when you leave the page.
window.addEventListener("pagehide", () => checker.forget());
