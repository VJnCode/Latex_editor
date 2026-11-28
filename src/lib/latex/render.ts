import katex from "katex";

export type RenderResult =
  { ok: true; html: string } | { ok: false; error: string; position?: number };

export interface RenderOptions {
  displayMode?: boolean;
  output?: "html" | "mathml" | "htmlAndMathml";
}

/**
 * Safe KaTeX rendering for untrusted input (also used server-side):
 * `trust: false` disables \href/\includegraphics etc., and `maxExpand`/`maxSize`
 * bound macro expansion and dimensions to prevent resource-exhaustion inputs.
 */
const SAFE_OPTIONS = {
  throwOnError: true,
  strict: "ignore",
  trust: false,
  maxExpand: 1000,
  maxSize: 50,
} as const;

export function renderLatex(latex: string, opts: RenderOptions = {}): RenderResult {
  try {
    const html = katex.renderToString(latex, {
      ...SAFE_OPTIONS,
      displayMode: opts.displayMode ?? true,
      output: opts.output ?? "htmlAndMathml",
    });
    return { ok: true, html };
  } catch (err) {
    if (err instanceof katex.ParseError) {
      return { ok: false, error: err.rawMessage || err.message, position: err.position };
    }
    return { ok: false, error: err instanceof Error ? err.message : "Unable to render" };
  }
}

/** Extracts the MathML markup (for pasting into Word, Google Docs, etc.). */
export function toMathML(latex: string, displayMode = true): string | null {
  const result = renderLatex(latex, { displayMode, output: "mathml" });
  if (!result.ok) return null;
  const match = result.html.match(/<math[\s\S]*<\/math>/);
  return match ? match[0] : null;
}
