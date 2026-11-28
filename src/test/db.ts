import { createDatabase } from "@/server/db/client";
import { runMigrations } from "@/server/db/migrate";
import { users } from "@/server/db/schema";

/** Spins up an isolated, migrated in-memory Postgres (PGlite) for a test file. */
export async function createTestDatabase() {
  const handle = createDatabase({ pgliteDir: "memory://" });
  await runMigrations(handle);
  return handle;
}

export async function seedUser(handle: Awaited<ReturnType<typeof createTestDatabase>>, id: string) {
  await handle.db.insert(users).values({ id, name: `User ${id}`, email: `${id}@example.com` });
  return id;
}
