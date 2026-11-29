import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface DatabaseHandle {
  db: Database;
  driver: "postgres" | "pglite";
  close: () => Promise<void>;
}

export interface CreateDatabaseOptions {
  /** Postgres connection string. When omitted, an embedded PGlite database is used. */
  url?: string;
  /** PGlite data directory, or `"memory://"` for an ephemeral in-memory database. */
  pgliteDir?: string;
  /** Max pooled connections (Postgres only). Keep low on serverless platforms. */
  poolSize?: number;
}

/**
 * Framework-agnostic database factory, shared by the app, CLI scripts and tests.
 * Production uses node-postgres against any managed Postgres (Neon, Supabase, RDS…);
 * local development and tests fall back to PGlite — real Postgres compiled to WASM.
 */
export function createDatabase(opts: CreateDatabaseOptions = {}): DatabaseHandle {
  if (opts.url) {
    const pool = new Pool({
      connectionString: opts.url,
      max: opts.poolSize ?? 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    // On Vercel Fluid compute, release idle clients before an instance is suspended
    // so connections aren't leaked. No-op everywhere else.
    if (process.env.VERCEL) attachDatabasePool(pool);
    return {
      db: drizzlePg(pool, { schema }) as unknown as Database,
      driver: "postgres",
      close: () => pool.end(),
    };
  }

  const dir = opts.pgliteDir ?? "memory://";
  if (!dir.startsWith("memory://")) mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  return {
    db: drizzlePglite(client, { schema }) as unknown as Database,
    driver: "pglite",
    close: () => client.close(),
  };
}
