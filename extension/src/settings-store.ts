import { DEFAULT_SETTINGS, normalizeSettings, type Settings } from "./settings";

/** The storage key that holds the settings. Nothing else is ever stored. */
export const SETTINGS_KEY = "settings";

/** The parts of chrome.storage.sync the store uses. */
export interface StorageAreaLike {
  get(keys: string | string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

type ChangeListener = (changes: Record<string, { newValue?: unknown }>, areaName: string) => void;

/** The parts of chrome.storage.onChanged the store uses. */
export interface StorageEventsLike {
  addListener(callback: ChangeListener): void;
  removeListener(callback: ChangeListener): void;
}

/** Read the settings. Missing, broken or unreadable settings give the defaults. */
export async function loadSettings(area: StorageAreaLike): Promise<Settings> {
  try {
    const stored = await area.get(SETTINGS_KEY);
    return normalizeSettings(stored[SETTINGS_KEY] ?? DEFAULT_SETTINGS);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** Change some settings, keep the rest, and save the cleaned result. Returns what was saved. */
export async function saveSettings(area: StorageAreaLike, changes: Partial<Settings>): Promise<Settings> {
  const next = normalizeSettings({ ...(await loadSettings(area)), ...changes });
  await area.set({ [SETTINGS_KEY]: next });
  return next;
}

/** Call onChange with the cleaned settings whenever they change in the given area. Returns a function that stops watching. */
export function watchSettings(
  events: StorageEventsLike,
  onChange: (settings: Settings) => void,
  areaName = "sync",
): () => void {
  const listener: ChangeListener = (changes, area) => {
    if (area !== areaName || !(SETTINGS_KEY in changes)) return;
    onChange(normalizeSettings(changes[SETTINGS_KEY].newValue ?? DEFAULT_SETTINGS));
  };
  events.addListener(listener);
  return () => events.removeListener(listener);
}

/**
 * The current settings for a content script: the defaults at first, then what
 * is stored, kept up to date when the options page saves.
 */
export class LiveSettings {
  current: Settings = { ...DEFAULT_SETTINGS };
  private stop: () => void = () => {};

  constructor(private readonly area: StorageAreaLike, private readonly events: StorageEventsLike) {}

  async start(): Promise<Settings> {
    let changed = false;
    this.stop = watchSettings(this.events, (settings) => {
      changed = true;
      this.current = settings;
    });
    const loaded = await loadSettings(this.area);
    // A change that arrived while loading is newer than what was read.
    if (!changed) this.current = loaded;
    return this.current;
  }

  dispose(): void {
    this.stop();
  }
}
