import "server-only";
import { env } from "@/server/env";
import { createDatabase, type Database, type DatabaseHandle } from "./client";

export type { Database } from "./client";
export * as tables from "./schema";

// Survive hot-module reloads in development without leaking connections.
const globalForDb = globalThis as unknown as { __dbHandle?: DatabaseHandle };

/** Lazily-initialised application database (never opened at import / build time). */
export function getDatabaseHandle(): DatabaseHandle {
  if (!globalForDb.__dbHandle) {
    const e = env();
    globalForDb.__dbHandle = createDatabase({
      url: e.DATABASE_URL,
      pgliteDir: e.PGLITE_DIR,
      // Serverless instances scale horizontally — keep each one's share of connections small.
      poolSize: process.env.VERCEL ? 5 : 10,
    });
  }
  return globalForDb.__dbHandle;
}

export function getDb(): Database {
  return getDatabaseHandle().db;
}
