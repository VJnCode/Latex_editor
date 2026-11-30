import { describe, expect, it } from "vitest";
import {
  COALESCE_MS,
  HISTORY_KEY,
  loadHistory,
  recordEntry,
  saveHistory,
  type HistoryEntry,
} from "./local-history";

const snap = (latex: string, extra: Partial<HistoryEntry> = {}) => ({
  latex,
  displayMode: true,
  title: "",
  ...extra,
});

describe("recordEntry", () => {
  it("adds the first entry", () => {
    const list = recordEntry([], snap("a"), 1000);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ latex: "a", at: 1000 });
  });

  it("ignores empty or oversized LaTeX", () => {
    expect(recordEntry([], snap("   "), 0)).toEqual([]);
    expect(recordEntry([], snap("x".repeat(10_001)), 0)).toEqual([]);
  });

  it("coalesces edits within the burst window", () => {
    let list = recordEntry([], snap("a"), 0);
    list = recordEntry(list, snap("ab"), 1000);
    list = recordEntry(list, snap("abc"), 2000);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ latex: "abc", at: 2000 });
  });

  it("starts a new entry after the window", () => {
    let list = recordEntry([], snap("a"), 0);
    list = recordEntry(list, snap("b"), COALESCE_MS + 1);
    expect(list.map((e) => e.latex)).toEqual(["b", "a"]);
  });

  it("starts a new entry when switching equations", () => {
    let list = recordEntry([], snap("a", { equationId: "one" }), 0);
    list = recordEntry(list, snap("b", { equationId: "two" }), 10);
    expect(list.map((e) => e.latex)).toEqual(["b", "a"]);
  });

  it("moves re-opened content to the top instead of duplicating", () => {
    let list = recordEntry([], snap("a"), 0);
    list = recordEntry(list, snap("b"), COALESCE_MS * 2);
    list = recordEntry(list, snap("a"), COALESCE_MS * 4);
    expect(list.map((e) => e.latex)).toEqual(["a", "b"]);
  });

  it("doesn't overwrite the newest entry when re-opening an older one mid-burst", () => {
    let list = recordEntry([], snap("old"), 0);
    list = recordEntry(list, snap("work"), COALESCE_MS * 2);
    list = recordEntry(list, snap("old"), COALESCE_MS * 2 + 1000);
    expect(list.map((e) => e.latex)).toEqual(["old", "work"]);
  });

  it("starts a fresh entry when asked, even mid-burst", () => {
    let list = recordEntry([], snap("work"), 0);
    list = recordEntry(list, snap("from server"), 1000, { fresh: true });
    expect(list.map((e) => e.latex)).toEqual(["from server", "work"]);
  });

  it("caps the list length", () => {
    let list: HistoryEntry[] = [];
    for (let i = 0; i < 10; i++)
      list = recordEntry(list, snap(`e${i}`), i * COALESCE_MS * 2, { limit: 5 });
    expect(list).toHaveLength(5);
    expect(list[0].latex).toBe("e9");
  });
});

describe("storage", () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
  };

  it("round-trips through storage", () => {
    const s = memory();
    const list = recordEntry([], snap("x^2", { title: "Square" }), 5);
    saveHistory(list, s);
    expect(loadHistory(s)).toEqual(list);
  });

  it("drops corrupt or malformed data", () => {
    const s = memory();
    s.setItem(HISTORY_KEY, "{not json");
    expect(loadHistory(s)).toEqual([]);
    s.setItem(HISTORY_KEY, JSON.stringify([{ id: 1 }, { foo: "bar" }]));
    expect(loadHistory(s)).toEqual([]);
  });

  it("survives a throwing storage", () => {
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(loadHistory(broken)).toEqual([]);
    expect(() => saveHistory([], broken)).not.toThrow();
  });
});
