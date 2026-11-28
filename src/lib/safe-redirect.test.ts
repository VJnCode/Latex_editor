import { describe, expect, it } from "vitest";
import { safeRedirect } from "./safe-redirect";

describe("safeRedirect", () => {
  it("allows same-origin relative paths", () => {
    expect(safeRedirect("/library?q=x#top")).toBe("/library?q=x#top");
    expect(safeRedirect("/edit/abc")).toBe("/edit/abc");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "library",
    "",
    null,
    undefined,
  ])("rejects %s", (target) => {
    expect(safeRedirect(target as string, "/fallback")).toBe("/fallback");
  });
});
