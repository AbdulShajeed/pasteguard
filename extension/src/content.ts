// Runs on every page. When you copy text, it is checked on your device with
// the same checks as the PasteGuard site. Nothing is stored or sent anywhere.
import { CopyChecker, selectedText, watchCopies } from "./copy-check";

const checker = new CopyChecker();

watchCopies({
  target: window,
  readSelection: () => selectedText(document),
  onCopy: (text) => {
    checker.check(text);
  },
});

// Forget the last copied text when you leave the page.
window.addEventListener("pagehide", () => checker.forget());
