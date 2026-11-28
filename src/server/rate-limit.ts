import { sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Unix epoch seconds when the current window resets. */
  reset: number;
}

/**
 * Fixed-window rate limiter backed by a single atomic Postgres upsert,
 * so limits hold across every server instance without extra infrastructure.
 */
export async function rateLimit(
  db: Database,
  key: string,
  { limit, windowSeconds }: { limit: number; windowSeconds: number },
): Promise<RateLimitResult> {
  const result = await db.execute<{ count: number; window_start: string | Date }>(sql`
    INSERT INTO api_rate_limits (key, count, window_start)
    VALUES (${key}, 1, now())
    ON CONFLICT (key) DO UPDATE SET
      count = CASE
        WHEN api_rate_limits.window_start <= now() - make_interval(secs => ${windowSeconds})
        THEN 1 ELSE api_rate_limits.count + 1 END,
      window_start = CASE
        WHEN api_rate_limits.window_start <= now() - make_interval(secs => ${windowSeconds})
        THEN now() ELSE api_rate_limits.window_start END
    RETURNING count, window_start
  `);
  const row = (result as unknown as { rows: { count: number; window_start: string | Date }[] })
    .rows[0];
  const count = Number(row.count);
  const windowStart = new Date(row.window_start).getTime();
  return {
    allowed: count <= limit,
    limit,
    remaining: Math.max(0, limit - count),
    reset: Math.ceil(windowStart / 1000) + windowSeconds,
  };
}
