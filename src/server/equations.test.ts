import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase, seedUser } from "@/test/db";
import { equationInput } from "@/lib/validation";
import {
  createEquationRepository,
  decodeCursor,
  NotFoundError,
  type EquationRepository,
} from "./equations";

let handle: Awaited<ReturnType<typeof createTestDatabase>>;
let repo: EquationRepository;
const alice = "alice";
const bob = "bob";

const input = (title: string, latex = "x^2") => equationInput.parse({ title, latex });

beforeAll(async () => {
  handle = await createTestDatabase();
  repo = createEquationRepository(handle.db);
  await seedUser(handle, alice);
  await seedUser(handle, bob);
});
afterAll(() => handle.close());

describe("equation repository", () => {
  it("creates and reads an equation for its owner", async () => {
    const created = await repo.create(alice, input("Pythagoras", "a^2+b^2=c^2"));
    expect(created).toMatchObject({
      title: "Pythagoras",
      visibility: "private",
      displayMode: true,
    });
    expect(created.id).toHaveLength(12);
    await expect(repo.get(alice, created.id)).resolves.toMatchObject({ id: created.id });
  });

  it("enforces ownership on read, update and delete", async () => {
    const eq = await repo.create(alice, input("Secret"));
    await expect(repo.get(bob, eq.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(repo.update(bob, eq.id, { title: "pwned" })).rejects.toBeInstanceOf(NotFoundError);
    await expect(repo.remove(bob, eq.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(repo.get(alice, eq.id)).resolves.toMatchObject({ title: "Secret" });
  });

  it("only exposes public equations through getPublic", async () => {
    const eq = await repo.create(alice, input("Euler", "e^{i\\pi}+1=0"));
    expect(await repo.getPublic(eq.id)).toBeNull();
    await repo.update(alice, eq.id, { visibility: "public" });
    expect(await repo.getPublic(eq.id)).toMatchObject({
      title: "Euler",
      author: { name: "User alice" },
    });
  });

  it("updates and bumps updatedAt", async () => {
    const eq = await repo.create(alice, input("Draft"));
    await new Promise((r) => setTimeout(r, 5));
    const updated = await repo.update(alice, eq.id, { latex: "y" });
    expect(updated.latex).toBe("y");
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThan(new Date(eq.updatedAt).getTime());
  });

  it("deletes", async () => {
    const eq = await repo.create(alice, input("Temp"));
    await repo.remove(alice, eq.id);
    await expect(repo.get(alice, eq.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("paginates with a stable keyset cursor and searches titles", async () => {
    for (let i = 0; i < 5; i++) await repo.create(bob, input(`Item ${i}`));
    await repo.create(bob, input("100% literal_match"));

    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await repo.list(bob, { limit: 2, cursor });
      seen.push(...page.items.map((i) => i.id));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    expect(seen).toHaveLength(6);
    expect(new Set(seen).size).toBe(6);

    const found = await repo.list(bob, { limit: 10, q: "item" });
    expect(found.items).toHaveLength(5);
    // LIKE wildcards in user input are escaped
    expect((await repo.list(bob, { limit: 10, q: "%" })).items).toHaveLength(1);
    expect((await repo.list(bob, { limit: 10, q: "1_0" })).items).toHaveLength(0);
  });

  it("decodes only well-formed cursors", () => {
    expect(decodeCursor("garbage")).toBeNull();
  });
});
