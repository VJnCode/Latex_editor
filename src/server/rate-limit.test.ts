import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "@/test/db";
import { rateLimit } from "./rate-limit";

let handle: Awaited<ReturnType<typeof createTestDatabase>>;
beforeAll(async () => (handle = await createTestDatabase()));
afterAll(() => handle.close());

describe("rateLimit", () => {
  it("allows up to the limit then blocks", async () => {
    const opts = { limit: 3, windowSeconds: 60 };
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await rateLimit(handle.db, "k1", opts));
    expect(results.map((r) => r.allowed)).toEqual([true, true, true, false]);
    expect(results[2].remaining).toBe(0);
  });

  it("tracks keys independently", async () => {
    const r = await rateLimit(handle.db, "k2", { limit: 1, windowSeconds: 60 });
    expect(r.allowed).toBe(true);
  });

  it("resets after the window elapses", async () => {
    const opts = { limit: 1, windowSeconds: 1 };
    expect((await rateLimit(handle.db, "k3", opts)).allowed).toBe(true);
    expect((await rateLimit(handle.db, "k3", opts)).allowed).toBe(false);
    await new Promise((r) => setTimeout(r, 1100));
    expect((await rateLimit(handle.db, "k3", opts)).allowed).toBe(true);
  });
});
