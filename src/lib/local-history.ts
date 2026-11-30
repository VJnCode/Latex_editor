import { LATEX_MAX_LENGTH } from "@/lib/validation";

/**
 * Device-local history of equations you've worked on — available without an account.
 * Consecutive edits within `COALESCE_MS` update the same entry, so a typing session
 * produces one item rather than one per keystroke.
 */
export interface HistoryEntry {
  id: string;
  latex: string;
  displayMode: boolean;
  title: string;
  /** Epoch ms of the last change. */
  at: number;
  /** Library equation this came from, if any. */
  equationId?: string;
}

export const HISTORY_KEY = "equa:history:v1";
export const HISTORY_LIMIT = 50;
export const COALESCE_MS = 2 * 60 * 1000;

type Snapshot = Omit<HistoryEntry, "id" | "at">;

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

/** Pure reducer: returns the next history list after recording `snap` at time `now`. */
export function recordEntry(
  list: HistoryEntry[],
  snap: Snapshot,
  now: number,
  opts: { limit?: number; fresh?: boolean } = {},
): HistoryEntry[] {
  const limit = opts.limit ?? HISTORY_LIMIT;
  if (!snap.latex.trim() || snap.latex.length > LATEX_MAX_LENGTH) return list;
  const sameContent = (e: HistoryEntry) =>
    e.latex === snap.latex && e.displayMode === snap.displayMode;
  const [head, ...rest] = list;

  // Same content as an existing entry: move it to the top (no duplicates).
  const existing = list.find(sameContent);
  if (existing) {
    return [{ ...existing, ...snap, at: now }, ...list.filter((e) => e !== existing)];
  }
  // Still in the same editing burst on the same equation: update in place. `fresh`
  // (e.g. content just opened from history) always starts a new entry so the
  // previous one isn't overwritten.
  if (!opts.fresh && head && now - head.at < COALESCE_MS && head.equationId === snap.equationId) {
    return [{ ...head, ...snap, at: now }, ...rest];
  }
  return [{ id: newId(), ...snap, at: now }, ...list].slice(0, limit);
}

function isEntry(v: unknown): v is HistoryEntry {
  const e = v as HistoryEntry;
  return (
    !!e &&
    typeof e.id === "string" &&
    typeof e.latex === "string" &&
    e.latex.length <= LATEX_MAX_LENGTH &&
    typeof e.displayMode === "boolean" &&
    typeof e.title === "string" &&
    typeof e.at === "number" &&
    (e.equationId === undefined || typeof e.equationId === "string")
  );
}

export function loadHistory(storage: Pick<Storage, "getItem"> = localStorage): HistoryEntry[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(0, HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

export function saveHistory(
  list: HistoryEntry[],
  storage: Pick<Storage, "setItem"> = localStorage,
) {
  try {
    storage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {
    /* quota exceeded or storage disabled — history is best-effort */
  }
}
