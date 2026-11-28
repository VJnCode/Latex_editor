import { LATEX_MAX_LENGTH } from "@/lib/validation";

export interface SharedEquation {
  latex: string;
  displayMode: boolean;
}

const HASH_KEY = "eq";

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

/** Encodes an equation into a compact, URL-safe fragment (never sent to the server). */
export function encodeShare(eq: SharedEquation): string {
  const payload = JSON.stringify({ v: 1, l: eq.latex, d: eq.displayMode ? 1 : 0 });
  return toBase64Url(new TextEncoder().encode(payload));
}

export function decodeShare(token: string): SharedEquation | null {
  try {
    const json = JSON.parse(new TextDecoder().decode(fromBase64Url(token)));
    if (json?.v !== 1 || typeof json.l !== "string" || json.l.length > LATEX_MAX_LENGTH)
      return null;
    return { latex: json.l, displayMode: json.d !== 0 };
  } catch {
    return null;
  }
}

export function buildShareUrl(origin: string, eq: SharedEquation): string {
  return `${origin}/#${HASH_KEY}=${encodeShare(eq)}`;
}

/** Reads `#eq=…` from a location hash. */
export function readShareFromHash(hash: string): SharedEquation | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const token = params.get(HASH_KEY);
  return token ? decodeShare(token) : null;
}
