"use client";

import { useCallback, useSyncExternalStore } from "react";
import { parseHistory, createHistory, HISTORY_KEY, type History } from "./store";
import type { HistoryEntry, NewHistoryEntry } from "./entry";

const CHANGE_EVENT = "pasteguard:history-changed";

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function browserHistory(): History {
  return createHistory(window.localStorage);
}

/** The raw stored text. It changes only when the history changes, so React can compare it cheaply. */
function getSnapshot(): string {
  try {
    return window.localStorage.getItem(HISTORY_KEY) ?? "";
  } catch {
    return "";
  }
}

const getServerSnapshot = () => "";

/** Saved results plus add, remove and clear. Updates in this tab and in other tabs. */
export function useScanHistory() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const entries: HistoryEntry[] = parseHistory(snapshot || null);

  const add = useCallback((entry: NewHistoryEntry) => {
    const saved = browserHistory().add(entry);
    if (saved) window.dispatchEvent(new Event(CHANGE_EVENT));
    return saved;
  }, []);

  const remove = useCallback((id: string) => {
    browserHistory().remove(id);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const clear = useCallback(() => {
    browserHistory().clear();
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { entries, add, remove, clear };
}
