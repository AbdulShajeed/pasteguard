// The options page: on or off, the risk level where warnings start, and sites to skip.
import { parseSiteList, type Settings, type WarnLevel } from "./settings";
import { loadSettings, saveSettings } from "./settings-store";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function fill(settings: Settings) {
  $<HTMLInputElement>("enabled").checked = settings.enabled;
  $<HTMLSelectElement>("warnFrom").value = settings.warnFrom;
  $<HTMLTextAreaElement>("skipSites").value = settings.skipSites.join("\n");
}

async function save(event: SubmitEvent) {
  event.preventDefault();
  const status = $("status");
  const { sites, rejected } = parseSiteList($<HTMLTextAreaElement>("skipSites").value);
  try {
    const saved = await saveSettings(chrome.storage.sync, {
      enabled: $<HTMLInputElement>("enabled").checked,
      warnFrom: $<HTMLSelectElement>("warnFrom").value as WarnLevel,
      skipSites: sites,
    });
    fill(saved);
    status.textContent = rejected.length > 0 ? `Saved. Left out what isn't a site name: ${rejected.join(", ")}` : "Saved.";
  } catch {
    status.textContent = "Could not save the settings. Try again.";
  }
}

$<HTMLFormElement>("form").addEventListener("submit", (e) => void save(e));
void loadSettings(chrome.storage.sync).then(fill);
