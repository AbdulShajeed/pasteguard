import { describe, expect, it } from "vitest";
import { memoryStorage } from "./memory-storage";
import { createHistory, HISTORY_KEY, MAX_ENTRIES, parseHistory } from "./store";

const sample = { source: "Pasted text", length: 120, score: 40, level: "high" as const, findingCount: 2 };

function makeHistory(storage = memoryStorage()) {
  let n = 0;
  const history = createHistory(storage, {
    now: () => new Date(Date.UTC(2026, 11, 14, 6, n)),
    newId: () => `id-${++n}`,
  });
  return { history, storage };
}

describe("history store", () => {
  it("starts empty", () => {
    expect(makeHistory().history.list()).toEqual([]);
  });

  it("saves a result with an id and a time", () => {
    const { history } = makeHistory();
    const saved = history.add(sample);
    expect(saved).toMatchObject({ ...sample, id: "id-1", at: "2026-12-14T06:01:00.000Z" });
    expect(history.list()).toEqual([saved]);
  });

  it("lists the newest first", () => {
    const { history } = makeHistory();
    history.add({ ...sample, source: "first.txt" });
    history.add({ ...sample, source: "second.txt" });
    expect(history.list().map((e) => e.source)).toEqual(["second.txt", "first.txt"]);
  });

  it("keeps only the newest entries", () => {
    const { history } = makeHistory();
    for (let i = 0; i < MAX_ENTRIES + 5; i++) history.add({ ...sample, length: i });
    const list = history.list();
    expect(list).toHaveLength(MAX_ENTRIES);
    expect(list[0].length).toBe(MAX_ENTRIES + 4);
  });

  it("never stores the checked text", () => {
    const { history, storage } = makeHistory();
    history.add(sample);
    expect(storage.data.get(HISTORY_KEY)).not.toContain("text\":");
    expect(Object.keys(JSON.parse(storage.data.get(HISTORY_KEY)!)[0]).sort()).toEqual(
      ["at", "findingCount", "id", "length", "level", "score", "source"],
    );
  });

  it("refuses an entry that fails validation", () => {
    const { history } = makeHistory();
    expect(history.add({ ...sample, score: 500 })).toBeNull();
    expect(history.add({ ...sample, source: "" })).toBeNull();
    expect(history.list()).toEqual([]);
  });

  it("removes one entry", () => {
    const { history } = makeHistory();
    const a = history.add(sample)!;
    const b = history.add(sample)!;
    history.remove(a.id);
    expect(history.list().map((e) => e.id)).toEqual([b.id]);
  });

  it("clears everything", () => {
    const { history, storage } = makeHistory();
    history.add(sample);
    history.clear();
    expect(history.list()).toEqual([]);
    expect(storage.data.has(HISTORY_KEY)).toBe(false);
  });

  it("survives corrupted storage and skips bad entries", () => {
    expect(parseHistory("not json")).toEqual([]);
    expect(parseHistory('{"a":1}')).toEqual([]);
    const good = { id: "x", at: "2026-12-14T06:00:00.000Z", ...sample };
    expect(parseHistory(JSON.stringify([good, { id: "bad" }, 7]))).toEqual([good]);
  });

  it("returns null instead of throwing when storage refuses a write", () => {
    const storage = memoryStorage();
    storage.setItem = () => {
      throw new Error("quota");
    };
    const { history } = makeHistory(storage);
    expect(history.add(sample)).toBeNull();
  });

  it("returns an empty list when reading throws", () => {
    const storage = memoryStorage();
    storage.getItem = () => {
      throw new Error("blocked");
    };
    expect(makeHistory(storage).history.list()).toEqual([]);
  });
});
