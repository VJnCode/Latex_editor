import path from "node:path";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import type { DatabaseHandle } from "./client";

export const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");

/** Apply all pending SQL migrations from ./drizzle (idempotent). */
export async function runMigrations(handle: DatabaseHandle, migrationsFolder = MIGRATIONS_DIR) {
  if (handle.driver === "postgres") {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await migratePg(handle.db as any, { migrationsFolder });
  } else {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await migratePglite(handle.db as any, { migrationsFolder });
  }
}
