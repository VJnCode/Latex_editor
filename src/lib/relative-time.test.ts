import { describe, expect, it } from "vitest";
import { relativeTime } from "./relative-time";

const now = Date.UTC(2026, 0, 10, 12);
const ago = (s: number) => now - s * 1000;

describe("relativeTime", () => {
  it.each([
    [10, "just now"],
    [90, "2 minutes ago"],
    [3600 * 3, "3 hours ago"],
    [3600 * 24, "yesterday"],
    [3600 * 24 * 14, "2 weeks ago"],
    [3600 * 24 * 400, "last year"],
  ])("%is ago → %s", (s, expected) => {
    expect(relativeTime(ago(s), now)).toBe(expected);
  });
});
