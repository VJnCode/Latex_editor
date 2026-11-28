export interface SnippetEdit {
  /** Range of the original document being replaced. */
  from: number;
  to: number;
  /** Text inserted in place of [from, to). */
  insert: string;
  /** Resulting selection, in post-edit document coordinates. */
  selection: { anchor: number; head: number };
}

const PLACEHOLDER = "{}";

/**
 * Computes the edit for inserting a palette snippet into the editor.
 *
 * - The cursor lands inside the first empty `{}` placeholder.
 * - If text is selected, it is wrapped into that placeholder and the cursor
 *   moves to the next placeholder (or the end of the snippet).
 * - Alphabetic control words (e.g. `\alpha`) get a trailing space when followed
 *   by a letter, so `\alpha` + `x` never becomes the unknown macro `\alphax`.
 */
export function computeSnippetEdit(
  doc: string,
  from: number,
  to: number,
  snippet: string,
): SnippetEdit {
  const lo = Math.max(0, Math.min(from, to, doc.length));
  const hi = Math.min(doc.length, Math.max(from, to));
  const selected = doc.slice(lo, hi);
  const first = snippet.indexOf(PLACEHOLDER);

  if (first === -1) {
    const nextChar = doc.charAt(hi);
    const needsSpace = /\\[A-Za-z]+$/.test(snippet) && /[A-Za-z]/.test(nextChar);
    const insert = snippet + (needsSpace ? " " : "");
    const end = lo + insert.length;
    return { from: lo, to: hi, insert, selection: { anchor: end, head: end } };
  }

  const insert = snippet.slice(0, first + 1) + selected + snippet.slice(first + 1);
  let cursor: number;
  if (selected) {
    const afterFilled = first + 1 + selected.length + 1;
    const next = insert.indexOf(PLACEHOLDER, afterFilled);
    cursor = lo + (next === -1 ? insert.length : next + 1);
  } else {
    cursor = lo + first + 1;
  }
  return { from: lo, to: hi, insert, selection: { anchor: cursor, head: cursor } };
}

/** Applies an edit to a plain string — used by tests and non-CodeMirror callers. */
export function applyEdit(doc: string, edit: SnippetEdit): string {
  return doc.slice(0, edit.from) + edit.insert + doc.slice(edit.to);
}
