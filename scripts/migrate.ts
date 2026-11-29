/**
 * Applies database migrations. Run with `npm run db:migrate`.
 * Uses DATABASE_URL when set, otherwise the local PGlite database in ./.data.
 */
import { config } from "dotenv";
config({ path: [".env.local", ".env"], quiet: true });
import { createDatabase } from "../src/server/db/client";
import { runMigrations } from "../src/server/db/migrate";

async function main() {
  const url = process.env.DATABASE_URL?.trim() || undefined;
  if (!url && (process.env.NODE_ENV === "production" || process.env.VERCEL)) {
    throw new Error(
      "DATABASE_URL is required to migrate in production (add it in Vercel → Settings → Environment Variables)",
    );
  }
  const handle = createDatabase({
    url,
    pgliteDir: process.env.PGLITE_DIR ?? "./.data/pglite",
    poolSize: 1,
  });
  const started = Date.now();
  console.log(`[migrate] applying migrations (${handle.driver})…`);
  await runMigrations(handle);
  await handle.close();
  console.log(`[migrate] done in ${Date.now() - started}ms`);
}

main().catch((err) => {
  console.error("[migrate] failed:", err);
  process.exit(1);
});
