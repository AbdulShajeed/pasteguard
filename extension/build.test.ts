import { describe, expect, it } from "vitest";
import { htmlScripts, manifestFiles, manifestScripts } from "./build.mjs";

describe("extension build helpers", () => {
  const manifest = {
    content_scripts: [{ matches: ["<all_urls>"], js: ["content.js"], css: ["toast.css"] }],
    background: { service_worker: "worker.js" },
    action: { default_popup: "popup.html" },
    options_ui: { page: "options.html" },
    icons: { "128": "icon-128.png" },
  };

  it("finds the scripts the manifest needs", () => {
    expect(manifestScripts(manifest)).toEqual(["content.js", "worker.js"]);
    expect(manifestScripts({})).toEqual([]);
  });

  it("finds every file the manifest points at", () => {
    expect(manifestFiles(manifest).sort()).toEqual(
      ["content.js", "icon-128.png", "options.html", "popup.html", "toast.css", "worker.js"].sort(),
    );
  });

  it("finds script tags in HTML pages", () => {
    const html = '<script type="module" src="popup.js"></script><script>inline()</script><script src="x.js"></script>';
    expect(htmlScripts(html)).toEqual(["popup.js", "x.js"]);
  });
});
