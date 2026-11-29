import type { NextConfig } from "next";
import { siteUrl } from "./src/lib/site";

const isDev = process.env.NODE_ENV !== "production";
// HTTPS-only headers are skipped for plain-HTTP runs (e.g. `docker compose` on localhost).
const isHttps = siteUrl().startsWith("https://");
// Vercel injects its feedback toolbar on preview deployments only.
const vercelLive = process.env.VERCEL_ENV === "preview" ? " https://vercel.live" : "";

/**
 * Content-Security-Policy.
 * - KaTeX renders with inline styles, so `style-src 'unsafe-inline'` is required.
 * - Next.js bootstraps hydration with inline scripts; a nonce-based policy would need a proxy.
 *   We still block every third-party script origin, plugins, framing and base-URI hijacking.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${vercelLive}`,
  `style-src 'self' 'unsafe-inline'${vercelLive}`,
  "img-src 'self' data: blob: https:",
  `font-src 'self' data:${vercelLive ? " https://vercel.live https://assets.vercel.com" : ""}`,
  `connect-src 'self'${isDev ? " ws:" : ""}${vercelLive ? " https://vercel.live wss://ws-us3.pusher.com" : ""}`,
  `frame-src 'self'${vercelLive}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(!isHttps
    ? []
    : [
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ]),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  poweredByHeader: false,
  // Self-contained server bundle for the Docker image (set in the Dockerfile).
  // Left off otherwise so `next start` and Vercel work normally.
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  // Native / WASM database drivers must not be bundled.
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
