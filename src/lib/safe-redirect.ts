/**
 * Returns `target` only if it is a same-origin relative path; otherwise `fallback`.
 * Prevents open redirects via `?next=https://evil.example` or `?next=//evil.example`.
 */
export function safeRedirect(target: string | null | undefined, fallback = "/library"): string {
  if (!target || typeof target !== "string") return fallback;
  if (!target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\"))
    return fallback;
  try {
    const url = new URL(target, "http://localhost");
    if (url.origin !== "http://localhost") return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
