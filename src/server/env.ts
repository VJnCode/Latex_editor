import "server-only";
import { z } from "zod";
import { deploymentOrigins, siteUrl } from "@/lib/site";

const DEV_SECRET = "dev-only-secret-do-not-use-in-production-0123456789";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.url(),
  DATABASE_URL: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || /^postgres(ql)?:\/\//.test(v), {
      message: "DATABASE_URL must be a postgres:// connection string",
    }),
  PGLITE_DIR: z.string().default("./.data/pglite"),
  BETTER_AUTH_SECRET: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type ServerEnv = z.infer<typeof schema> & {
  BETTER_AUTH_SECRET: string;
  /** All origins this deployment is served from (Vercel production, branch and preview URLs). */
  TRUSTED_ORIGINS: string[];
};

let cached: ServerEnv | undefined;

/** `next build` evaluates server modules without production secrets — don't fail there. */
const isBuildPhase = () => process.env.NEXT_PHASE === "phase-production-build";

/**
 * Validated server environment. Parsed lazily on first use so a misconfigured
 * deployment fails fast with a readable message instead of a cryptic runtime error.
 */
export function env(): ServerEnv {
  if (cached) return cached;

  // On Vercel the public URL is derived from system variables when not set explicitly.
  const parsed = schema.safeParse({ ...process.env, NEXT_PUBLIC_APP_URL: siteUrl() });
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  • ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${issues.join("\n")}`);
  }
  const e = parsed.data;
  const isProd = e.NODE_ENV === "production" && !isBuildPhase();

  if (isProd) {
    const problems: string[] = [];
    if (!e.DATABASE_URL) problems.push("DATABASE_URL is required in production");
    if (!e.BETTER_AUTH_SECRET || e.BETTER_AUTH_SECRET.length < 32)
      problems.push("BETTER_AUTH_SECRET must be set (min 32 chars) in production");
    if (problems.length)
      throw new Error(`Invalid production configuration:\n  • ${problems.join("\n  • ")}`);
  }

  cached = {
    ...e,
    BETTER_AUTH_SECRET: e.BETTER_AUTH_SECRET || DEV_SECRET,
    TRUSTED_ORIGINS: deploymentOrigins(),
  };
  return cached;
}

export function oauthProviders() {
  const e = env();
  return {
    github: Boolean(e.GITHUB_CLIENT_ID && e.GITHUB_CLIENT_SECRET),
    google: Boolean(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET),
  };
}
