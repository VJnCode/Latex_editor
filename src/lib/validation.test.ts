import { describe, expect, it } from "vitest";
import {
  equationId,
  equationInput,
  equationPatch,
  LATEX_MAX_LENGTH,
  listQuery,
} from "./validation";

describe("validation", () => {
  it("applies defaults and trims titles", () => {
    expect(equationInput.parse({ title: "  T  ", latex: "x" })).toEqual({
      title: "T",
      latex: "x",
      displayMode: true,
      visibility: "private",
    });
  });

  it("rejects empty or oversized input", () => {
    expect(equationInput.safeParse({ title: "", latex: "x" }).success).toBe(false);
    expect(equationInput.safeParse({ title: "t", latex: "   " }).success).toBe(false);
    expect(
      equationInput.safeParse({ title: "t", latex: "x".repeat(LATEX_MAX_LENGTH + 1) }).success,
    ).toBe(false);
    expect(
      equationInput.safeParse({ title: "t", latex: "x", visibility: "everyone" }).success,
    ).toBe(false);
  });

  it("requires at least one field in a patch", () => {
    expect(equationPatch.safeParse({}).success).toBe(false);
    expect(equationPatch.safeParse({ title: "x" }).success).toBe(true);
  });

  it("does not inject defaults into a patch", () => {
    expect(equationPatch.parse({ title: "x" })).toEqual({ title: "x" });
    expect(equationPatch.safeParse({ title: "x", userId: "someone-else" }).success).toBe(false);
  });

  it("coerces and bounds list query params", () => {
    expect(listQuery.parse({ limit: "5" })).toMatchObject({ limit: 5 });
    expect(listQuery.safeParse({ limit: "1000" }).success).toBe(false);
    expect(listQuery.parse({ q: "  " }).q).toBeUndefined();
  });

  it("validates ids", () => {
    expect(equationId.safeParse("abcDEF123_-x").success).toBe(true);
    expect(equationId.safeParse("../../etc").success).toBe(false);
  });
});
