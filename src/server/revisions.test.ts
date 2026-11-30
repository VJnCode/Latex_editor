import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase, seedUser } from "@/test/db";
import { equationInput } from "@/lib/validation";
import { equationRevisions } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import {
  createEquationRepository,
  MAX_REVISIONS,
  NotFoundError,
  type EquationRepository,
} from "./equations";

let handle: Awaited<ReturnType<typeof createTestDatabase>>;
let repo: EquationRepository;
const alice = "alice";
const bob = "bob";

const create = (latex = "x^2", title = "Eq") =>
  repo.create(alice, equationInput.parse({ title, latex }));

beforeAll(async () => {
  handle = await createTestDatabase();
  repo = createEquationRepository(handle.db);
  await seedUser(handle, alice);
  await seedUser(handle, bob);
});
afterAll(() => handle.close());

describe("equation revisions", () => {
  it("records version 1 on create", async () => {
    const item = await create("a+b");
    const revs = await repo.listRevisions(alice, item.id);
    expect(revs).toHaveLength(1);
    expect(revs[0]).toMatchObject({ version: 1, latex: "a+b", message: "Created" });
  });

  it("adds a revision only when content changes", async () => {
    const item = await create("a");
    await repo.update(alice, item.id, { latex: "b" });
    await repo.update(alice, item.id, { latex: "b" }); // no-op
    await repo.update(alice, item.id, { visibility: "public" }); // not content
    await repo.update(alice, item.id, { title: "Renamed" });
    await repo.update(alice, item.id, { displayMode: false });

    const revs = await repo.listRevisions(alice, item.id);
    expect(revs.map((r) => r.version)).toEqual([4, 3, 2, 1]);
    expect(revs[0]).toMatchObject({ title: "Renamed", latex: "b", displayMode: false });
    expect(revs[3]).toMatchObject({ latex: "a" });
  });

  it("restores an old version as a new revision", async () => {
    const item = await create("first", "Original");
    await repo.update(alice, item.id, { latex: "second", title: "Changed" });

    const restored = await repo.restoreRevision(alice, item.id, 1);
    expect(restored).toMatchObject({ latex: "first", title: "Original" });

    const revs = await repo.listRevisions(alice, item.id);
    expect(revs[0]).toMatchObject({
      version: 3,
      latex: "first",
      message: "Restored from version 1",
    });
    expect(revs).toHaveLength(3);
  });

  it("keeps visibility when restoring", async () => {
    const item = await create("v1");
    await repo.update(alice, item.id, { latex: "v2", visibility: "public" });
    const restored = await repo.restoreRevision(alice, item.id, 1);
    expect(restored.visibility).toBe("public");
  });

  it("is owner-scoped", async () => {
    const item = await create();
    await expect(repo.listRevisions(bob, item.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(repo.restoreRevision(bob, item.id, 1)).rejects.toBeInstanceOf(NotFoundError);
    await expect(repo.restoreRevision(alice, item.id, 99)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("assigns unique versions under concurrent saves", async () => {
    const item = await create("0");
    await Promise.all(
      Array.from({ length: 8 }, (_, i) => repo.update(alice, item.id, { latex: `n${i}` })),
    );
    const versions = (await repo.listRevisions(alice, item.id)).map((r) => r.version);
    expect(versions).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  it(`prunes history beyond ${MAX_REVISIONS} revisions`, async () => {
    const item = await create("start");
    for (let i = 0; i < MAX_REVISIONS + 4; i++) {
      await repo.update(alice, item.id, { latex: `v${i}` });
    }
    const rows = await handle.db
      .select({ v: equationRevisions.version })
      .from(equationRevisions)
      .where(eq(equationRevisions.equationId, item.id));
    expect(rows).toHaveLength(MAX_REVISIONS);
    expect(Math.min(...rows.map((r) => r.v))).toBe(6);
  });

  it("deletes history with the equation", async () => {
    const item = await create();
    await repo.remove(alice, item.id);
    const rows = await handle.db
      .select()
      .from(equationRevisions)
      .where(eq(equationRevisions.equationId, item.id));
    expect(rows).toHaveLength(0);
  });
});
