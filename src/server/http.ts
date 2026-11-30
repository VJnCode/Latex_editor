import "server-only";
import { z } from "zod";
import { getDb } from "@/server/db";
import { logger } from "@/server/logger";
import { NotFoundError } from "@/server/equations";
import { rateLimit } from "@/server/rate-limit";
import { getUserFromRequest, type CurrentUser } from "@/server/session";

/** RFC 9457 "problem details" error responses. */
export function problem(status: number, title: string, detail?: string, extra?: object) {
  return Response.json(
    { type: "about:blank", status, title, ...(detail ? { detail } : {}), ...extra },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const clientIp = (req: Request) =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  req.headers.get("x-real-ip") ||
  "unknown";

interface HandlerContext {
  user: CurrentUser;
  requestId: string;
}

/**
 * Wraps an authenticated REST handler with: request id, session auth, per-user rate
 * limiting, input-validation → 422, not-found → 404, and structured error logging.
 */
export function authedRoute<Ctx>(
  handler: (req: Request, ctx: Ctx, h: HandlerContext) => Promise<Response>,
  /** `bucket` gives a route its own counter so a strict write limit isn't consumed by reads. */
  opts: { limit?: number; windowSeconds?: number; bucket?: string } = {},
) {
  return async (req: Request, ctx: Ctx): Promise<Response> => {
    const requestId = req.headers.get("x-request-id") ?? crypto.randomUUID();
    const started = Date.now();
    let res: Response;
    try {
      const user = await getUserFromRequest(req);
      if (!user) {
        res = problem(401, "Unauthorized", "Sign in to use this endpoint.");
      } else {
        const rl = await rateLimit(
          getDb(),
          `api:${opts.bucket ?? "default"}:${user.id}:${clientIp(req)}`,
          {
            limit: opts.limit ?? 120,
            windowSeconds: opts.windowSeconds ?? 60,
          },
        );
        if (!rl.allowed) {
          res = problem(429, "Too Many Requests", "Rate limit exceeded. Try again later.");
          res.headers.set(
            "Retry-After",
            String(Math.max(1, rl.reset - Math.floor(Date.now() / 1000))),
          );
        } else {
          res = await handler(req, ctx, { user, requestId });
        }
        res.headers.set("RateLimit-Limit", String(rl.limit));
        res.headers.set("RateLimit-Remaining", String(rl.remaining));
        res.headers.set("RateLimit-Reset", String(rl.reset));
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        res = problem(422, "Validation failed", undefined, {
          errors: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        });
      } else if (err instanceof NotFoundError) {
        res = problem(404, "Not Found", err.message);
      } else if (err instanceof HttpError) {
        res = problem(err.status, err.message);
      } else {
        logger.error("Unhandled API error", { requestId, method: req.method, url: req.url, err });
        res = problem(500, "Internal Server Error", `Reference: ${requestId}`);
      }
    }
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("Cache-Control", "no-store");
    logger.info("api", {
      requestId,
      method: req.method,
      path: new URL(req.url).pathname,
      status: res.status,
      ms: Date.now() - started,
    });
    return res;
  };
}

/** Parse a JSON body, mapping malformed JSON to a 400. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "Request body must be valid JSON");
  }
}
