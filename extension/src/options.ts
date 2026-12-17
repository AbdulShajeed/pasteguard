// The options page: on or off, the risk level where warnings start, and sites to skip.
import { DEFAULT_SETTINGS, normalizeSettings, parseSiteList, type Settings } from "./settings";

const KEY = "settings";
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function fill(settings: Settings) {
  $<HTMLInputElement>("enabled").checked = settings.enabled;
  $<HTMLSelectElement>("warnFrom").value = settings.warnFrom;
  $<HTMLTextAreaElement>("skipSites").value = settings.skipSites.join("\n");
}

async function load() {
  const stored = await chrome.storage.sync.get(KEY);
  fill(normalizeSettings(stored[KEY] ?? DEFAULT_SETTINGS));
}

async function save(event: SubmitEvent) {
  event.preventDefault();
  const status = $("status");
  const { sites, rejected } = parseSiteList($<HTMLTextAreaElement>("skipSites").value);
  const settings = normalizeSettings({
    enabled: $<HTMLInputElement>("enabled").checked,
    warnFrom: $<HTMLSelectElement>("warnFrom").value,
    skipSites: sites,
  });
  await chrome.storage.sync.set({ [KEY]: settings });
  fill(settings);
  status.textContent = rejected.length > 0 ? `Saved. Left out what isn't a site name: ${rejected.join(", ")}` : "Saved.";
}

$<HTMLFormElement>("form").addEventListener("submit", (e) => void save(e));
void load();
