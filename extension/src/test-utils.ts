// Helpers shared by the extension tests. Not bundled into the extension.
import type { StorageAreaLike, StorageEventsLike } from "./settings-store";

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
