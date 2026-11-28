import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDatabaseHandle } from "@/server/db";
import { logger } from "@/server/logger";

/** Liveness + readiness probe for load balancers, uptime monitors and Docker HEALTHCHECK. */
export async function GET() {
  await connection();
  const started = Date.now();
  try {
    const handle = getDatabaseHandle();
    await handle.db.execute(sql`select 1`);
    return Response.json(
      { status: "ok", database: { driver: handle.driver, latencyMs: Date.now() - started } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    logger.error("Health check failed", { err });
    return Response.json(
      { status: "error", database: "unreachable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
