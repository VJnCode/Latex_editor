import { describe, expect, it } from "vitest";
import { buildShareUrl, decodeShare, encodeShare, readShareFromHash } from "./share";

describe("share links", () => {
  it("round-trips LaTeX including unicode", () => {
    const eq = { latex: "\\text{café} \\to ∞ + \\frac{π}{2}", displayMode: false };
    expect(decodeShare(encodeShare(eq))).toEqual(eq);
  });

  it("produces URL-safe tokens", () => {
    expect(encodeShare({ latex: "???>>>~~~".repeat(20), displayMode: true })).toMatch(
      /^[A-Za-z0-9_-]+$/,
    );
  });

  it("reads from a location hash", () => {
    const url = buildShareUrl("https://example.com", { latex: "x^2", displayMode: true });
    expect(readShareFromHash(new URL(url).hash)).toEqual({ latex: "x^2", displayMode: true });
    expect(readShareFromHash("#other=1")).toBeNull();
  });

  it("rejects malformed tokens", () => {
    expect(decodeShare("not-valid!!")).toBeNull();
    expect(decodeShare(btoa(JSON.stringify({ v: 2, l: "x" })))).toBeNull();
  });
});
