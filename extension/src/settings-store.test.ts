import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "./settings";
import {
  LiveSettings,
  SETTINGS_KEY,
  loadSettings,
  saveSettings,
  watchSettings,
  type StorageAreaLike,
  type StorageEventsLike,
} from "./settings-store";

/** An in-memory stand-in for chrome.storage.sync and chrome.storage.onChanged. */
export function fakeStorage(initial: Record<string, unknown> = {}) {
  const data: Record<string, unknown> = structuredClone(initial);
  const listeners = new Set<Parameters<StorageEventsLike["addListener"]>[0]>();
  const writes: Record<string, unknown>[] = [];
  const area: StorageAreaLike = {
    async get(keys) {
      const list = keys === null ? Object.keys(data) : Array.isArray(keys) ? keys : [keys];
      return Object.fromEntries(list.filter((k) => k in data).map((k) => [k, structuredClone(data[k])]));
    },
    async set(items) {
      writes.push(structuredClone(items));
      const changes: Record<string, { oldValue?: unknown; newValue?: unknown }> = {};
      for (const [k, v] of Object.entries(items)) {
        changes[k] = { oldValue: data[k], newValue: structuredClone(v) };
        data[k] = structuredClone(v);
      }
      for (const l of listeners) l(changes, "sync");
    },
  };
  const events: StorageEventsLike = {
    addListener: (l) => void listeners.add(l),
    removeListener: (l) => void listeners.delete(l),
  };
  const emit = (changes: Record<string, { newValue?: unknown }>, areaName = "sync") => {
    for (const l of listeners) l(changes, areaName);
  };
  return { area, events, data, writes, emit, listeners };
}

describe("settings storage", () => {
  it("loads the defaults when nothing is stored", async () => {
    expect(await loadSettings(fakeStorage().area)).toEqual(DEFAULT_SETTINGS);
  });

  it("loads and cleans stored settings", async () => {
    const { area } = fakeStorage({ [SETTINGS_KEY]: { enabled: false, warnFrom: "bogus", skipSites: ["https://x.com/a"] } });
    expect(await loadSettings(area)).toEqual({ enabled: false, warnFrom: "medium", skipSites: ["x.com"] });
  });

  it("gives the defaults when storage fails", async () => {
    const area: StorageAreaLike = {
      get: () => Promise.reject(new Error("quota")),
      set: () => Promise.resolve(),
    };
    expect(await loadSettings(area)).toEqual(DEFAULT_SETTINGS);
  });

  it("saves a change, keeps the other settings, and writes only the settings key", async () => {
    const store = fakeStorage({ [SETTINGS_KEY]: { enabled: true, warnFrom: "high", skipSites: ["a.com"] } });
    const saved = await saveSettings(store.area, { enabled: false });
    expect(saved).toEqual({ enabled: false, warnFrom: "high", skipSites: ["a.com"] });
    expect(store.writes).toEqual([{ [SETTINGS_KEY]: saved }]);
    expect(await loadSettings(store.area)).toEqual(saved);
  });

  it("cleans what it saves", async () => {
    const store = fakeStorage();
    const saved = await saveSettings(store.area, { skipSites: ["WWW.Example.com", "bad site"] } as never);
    expect(saved.skipSites).toEqual(["example.com"]);
  });

  it("reports changes in the sync area only, and stops when asked", async () => {
    const store = fakeStorage();
    const seen: boolean[] = [];
    const stop = watchSettings(store.events, (s) => seen.push(s.enabled));
    store.emit({ [SETTINGS_KEY]: { newValue: { enabled: false } } });
    store.emit({ [SETTINGS_KEY]: { newValue: { enabled: true } } }, "local");
    store.emit({ other: { newValue: 1 } });
    store.emit({ [SETTINGS_KEY]: {} });
    expect(seen).toEqual([false, true]);
    stop();
    expect(store.listeners.size).toBe(0);
  });

  it("keeps a content script's settings live", async () => {
    const store = fakeStorage({ [SETTINGS_KEY]: { enabled: true, warnFrom: "low", skipSites: [] } });
    const live = new LiveSettings(store.area, store.events);
    expect(live.current).toEqual(DEFAULT_SETTINGS);
    await live.start();
    expect(live.current.warnFrom).toBe("low");
    await saveSettings(store.area, { warnFrom: "high" });
    expect(live.current.warnFrom).toBe("high");
    live.dispose();
    await saveSettings(store.area, { warnFrom: "medium" });
    expect(live.current.warnFrom).toBe("high");
  });

  it("prefers a change that lands while the first load is running", async () => {
    const store = fakeStorage({ [SETTINGS_KEY]: { enabled: true } });
    const slow: StorageAreaLike = {
      get: async (keys) => {
        const result = await store.area.get(keys);
        store.emit({ [SETTINGS_KEY]: { newValue: { enabled: false } } });
        return result;
      },
      set: store.area.set,
    };
    const live = new LiveSettings(slow, store.events);
    await live.start();
    expect(live.current.enabled).toBe(false);
  });
});
