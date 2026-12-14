import { historyEntrySchema, type HistoryEntry, type NewHistoryEntry } from "./entry";

/** The part of the browser's Storage API that the history uses. */
export type HistoryStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const HISTORY_KEY = "pasteguard:history";
/** The oldest entries are dropped beyond this. */
export const MAX_ENTRIES = 20;

export interface HistoryOptions {
  now?: () => Date;
  newId?: () => string;
}

/** Turn stored text back into entries. Anything that fails validation is skipped. */
export function parseHistory(raw: string | null): HistoryEntry[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    const parsed = historyEntrySchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

function readAll(storage: HistoryStorage): HistoryEntry[] {
  try {
    return parseHistory(storage.getItem(HISTORY_KEY));
  } catch {
    return [];
  }
}

/** A short history of saved results, kept in this browser only. */
export function createHistory(storage: HistoryStorage, options: HistoryOptions = {}) {
  const now = options.now ?? (() => new Date());
  const newId = options.newId ?? (() => crypto.randomUUID());

  return {
    /** All entries, newest first. */
    list(): HistoryEntry[] {
      return readAll(storage);
    },

    /** Save a result at the top. Returns the saved entry, or null if storage refused it. */
    add(entry: NewHistoryEntry): HistoryEntry | null {
      const saved: HistoryEntry = { ...entry, id: newId(), at: now().toISOString() };
      const checked = historyEntrySchema.safeParse(saved);
      if (!checked.success) return null;
      try {
        const next = [checked.data, ...readAll(storage)].slice(0, MAX_ENTRIES);
        storage.setItem(HISTORY_KEY, JSON.stringify(next));
        return checked.data;
      } catch {
        return null;
      }
    },

    /** Remove one entry. */
    remove(id: string): void {
      try {
        const next = readAll(storage).filter((e) => e.id !== id);
        storage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable: nothing to remove
      }
    },

    /** Delete the whole history. */
    clear(): void {
      try {
        storage.removeItem(HISTORY_KEY);
      } catch {
        // storage unavailable: nothing to clear
      }
    },
  };
}

export type History = ReturnType<typeof createHistory>;
