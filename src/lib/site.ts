/**
 * Brand and deployment URL — the single source of truth for the product name
 * and the public origin. Safe to import from server, client and `next.config.ts`.
 */
export const site = {
  name: "Equa",
  tagline: "Beautiful math, typed fast.",
  description:
    "Equa is a fast LaTeX equation editor with a visual symbol palette, live KaTeX preview, PNG/SVG/MathML export and a cloud library for your equations.",
  repo: "https://github.com/VJnCode/Latex_editor",
  colors: { from: "#8b5cf6", to: "#3b82f6", ink: "#0b0b12" },
} as const;

const withProtocol = (host: string) => (host.startsWith("http") ? host : `https://${host}`);

/**
 * Public origin of the running deployment (no trailing slash).
 *
 * 1. `NEXT_PUBLIC_APP_URL` when set explicitly (custom domain).
 * 2. On Vercel production: the project's production domain.
 * 3. On Vercel previews: the unique deployment URL.
 * 4. `http://localhost:3000` for local development.
 */
export function siteUrl(source: Record<string, string | undefined> = process.env): string {
  const explicit = source.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  if (source.VERCEL_ENV === "production" && source.VERCEL_PROJECT_PRODUCTION_URL)
    return withProtocol(source.VERCEL_PROJECT_PRODUCTION_URL);
  if (source.VERCEL_URL) return withProtocol(source.VERCEL_URL);
  return "http://localhost:3000";
}

/** Every origin a Vercel deployment can be reached on (production, branch and deployment URLs). */
export function deploymentOrigins(source: Record<string, string | undefined> = process.env) {
  const hosts = [
    source.VERCEL_PROJECT_PRODUCTION_URL,
    source.VERCEL_BRANCH_URL,
    source.VERCEL_URL,
  ].filter((h): h is string => Boolean(h));
  return [...new Set([siteUrl(source), ...hosts.map(withProtocol)])];
}
