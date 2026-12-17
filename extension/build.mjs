// Builds the PasteGuard extension into extension/dist, ready for "Load unpacked".
//
// The manifest and the HTML pages name the scripts they need (content.js,
// popup.js and so on). Each one is bundled from extension/src/<name>.ts with
// esbuild, together with the shared checks from src/lib/core.ts, so the
// extension ships as plain local files with nothing loaded from the network.
import { build } from "esbuild";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = import.meta.dirname;
const out = path.join(root, "dist");
const staticDir = path.join(root, "static");

/** Script names (without .js) referenced by the manifest. */
export function manifestScripts(manifest) {
  const names = new Set();
  for (const cs of manifest.content_scripts ?? []) for (const js of cs.js ?? []) names.add(js);
  if (manifest.background?.service_worker) names.add(manifest.background.service_worker);
  return [...names];
}

/** Local script names referenced by an HTML page through <script src="...">. */
export function htmlScripts(html) {
  return [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
}

/** Every file the manifest points at, so a missing file fails the build instead of the browser. */
export function manifestFiles(manifest) {
  const files = new Set(manifestScripts(manifest));
  if (manifest.action?.default_popup) files.add(manifest.action.default_popup);
  if (manifest.options_ui?.page) files.add(manifest.options_ui.page);
  for (const cs of manifest.content_scripts ?? []) for (const css of cs.css ?? []) files.add(css);
  for (const icon of Object.values(manifest.icons ?? {})) files.add(icon);
  return [...files];
}

async function main() {
  const manifest = JSON.parse(readFileSync(path.join(root, "manifest.json"), "utf8"));
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const scripts = new Set(manifestScripts(manifest));
  if (existsSync(staticDir)) {
    cpSync(staticDir, out, { recursive: true });
    for (const file of readdirSync(staticDir)) {
      if (file.endsWith(".html")) for (const s of htmlScripts(readFileSync(path.join(staticDir, file), "utf8"))) scripts.add(s);
    }
  }

  for (const script of scripts) {
    if (/^[a-z]+:/i.test(script) || script.startsWith("//")) throw new Error(`Remote script not allowed: ${script}`);
    const entry = path.join(root, "src", script.replace(/\.js$/, ".ts"));
    if (!existsSync(entry)) throw new Error(`${script} is referenced but ${path.relative(root, entry)} does not exist`);
    await build({
      entryPoints: [entry],
      outfile: path.join(out, script),
      bundle: true,
      format: "iife",
      target: "chrome120",
      platform: "browser",
      legalComments: "none",
      logLevel: "warning",
    });
  }

  writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  const missing = manifestFiles(manifest).filter((f) => !existsSync(path.join(out, f)));
  if (missing.length > 0) throw new Error(`The manifest names files that were not built: ${missing.join(", ")}`);
  console.log(`Built ${manifest.name} ${manifest.version} into ${path.relative(process.cwd(), out) || "."} (${scripts.size} scripts)`);
}

if (process.argv[1] === import.meta.filename) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
