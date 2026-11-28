import { describe, expect, it } from "vitest";
import { renderLatex } from "./render";
import { ALL_SYMBOLS, SYMBOL_CATEGORIES, searchSymbols } from "./symbols";

describe("symbol catalog", () => {
  it("has unique ids within each category", () => {
    for (const cat of SYMBOL_CATEGORIES) {
      const ids = cat.symbols.map((s) => s.id);
      expect(new Set(ids).size, cat.id).toBe(ids.length);
    }
  });

  it.each(ALL_SYMBOLS.map((s) => [`${s.category}/${s.id}`, s] as const))(
    "%s renders without errors",
    (_name, symbol) => {
      const preview = renderLatex(symbol.preview ?? symbol.insert);
      expect(preview, symbol.preview ?? symbol.insert).toMatchObject({ ok: true });
      expect(renderLatex(symbol.insert), symbol.insert).toMatchObject({ ok: true });
    },
  );

  it("searches by label, command and keyword", () => {
    expect(searchSymbols("alpha").map((s) => s.id)).toContain("alpha");
    expect(searchSymbols("\\frac").map((s) => s.id)).toContain("frac");
    expect(searchSymbols("piecewise").map((s) => s.id)).toContain("cases");
    expect(searchSymbols("   ")).toEqual([]);
  });
});
