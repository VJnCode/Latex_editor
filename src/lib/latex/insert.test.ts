import { describe, expect, it } from "vitest";
import { applyEdit, computeSnippetEdit } from "./insert";

const run = (doc: string, from: number, to: number, snippet: string) => {
  const edit = computeSnippetEdit(doc, from, to, snippet);
  return { text: applyEdit(doc, edit), cursor: edit.selection.head };
};

describe("computeSnippetEdit", () => {
  it("places the cursor inside the first placeholder", () => {
    const { text, cursor } = run("", 0, 0, "\\frac{}{}");
    expect(text).toBe("\\frac{}{}");
    expect(cursor).toBe("\\frac{".length);
  });

  it("wraps selected text into the first placeholder and jumps to the next one", () => {
    const { text, cursor } = run("a+b", 0, 3, "\\frac{}{}");
    expect(text).toBe("\\frac{a+b}{}");
    expect(cursor).toBe("\\frac{a+b}{".length);
  });

  it("moves to the end of the snippet when there is no next placeholder", () => {
    const { text, cursor } = run("x", 0, 1, "\\sqrt{}");
    expect(text).toBe("\\sqrt{x}");
    expect(cursor).toBe(text.length);
  });

  it("inserts at an arbitrary cursor position", () => {
    const { text, cursor } = run("a = b", 4, 4, "\\alpha");
    expect(text).toBe("a = \\alpha b");
    expect(cursor).toBe("a = \\alpha ".length);
  });

  it("adds a space only when a letter follows a control word", () => {
    expect(run("x", 0, 0, "\\alpha").text).toBe("\\alpha x");
    expect(run("1", 0, 0, "\\alpha").text).toBe("\\alpha1");
    expect(run("", 0, 0, "\\alpha").text).toBe("\\alpha");
    expect(run("x", 0, 0, "+").text).toBe("+x");
  });

  it("replaces a selection with a plain symbol", () => {
    expect(run("a * b", 2, 3, "\\times").text).toBe("a \\times b");
  });

  it("normalises reversed and out-of-range selections", () => {
    expect(run("abc", 3, 0, "\\hat{}").text).toBe("\\hat{abc}");
    expect(run("abc", 99, 99, "+").text).toBe("abc+");
  });
});
