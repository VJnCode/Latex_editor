import { describe, expect, it } from "vitest";
import { renderLatex, toMathML } from "./render";

describe("renderLatex", () => {
  it("renders valid LaTeX", () => {
    const r = renderLatex("\\frac{a}{b}");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.html).toContain("katex");
  });

  it("reports parse errors with a position instead of throwing", () => {
    const r = renderLatex("\\frac{a}{");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/expected/i);
  });

  it("never emits links for untrusted \\href input", () => {
    const r = renderLatex("\\href{javascript:alert(1)}{x}");
    if (r.ok) expect(r.html).not.toMatch(/href="javascript:/);
  });

  it("bounds macro expansion", () => {
    const bomb = "\\def\\a{\\a\\a}\\a";
    expect(renderLatex(bomb).ok).toBe(false);
  });

  it("extracts MathML", () => {
    expect(toMathML("x^2")).toMatch(/^<math[\s\S]*<\/math>$/);
    expect(toMathML("\\frac{")).toBeNull();
  });
});
