import { renderLatex } from "@/lib/latex/render";
import { cn } from "@/lib/utils";

interface MathProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Renders LaTeX with KaTeX. Works in both Server and Client Components —
 * on the server the HTML ships pre-rendered, so no client JS is needed to show math.
 * Output is safe: KaTeX escapes input and `trust: false` blocks link/HTML commands.
 */
export function Math({ latex, displayMode = true, className }: MathProps) {
  const result = renderLatex(latex, { displayMode, output: "html" });
  if (!result.ok) {
    return (
      <code className={cn("font-mono text-xs break-all text-destructive", className)}>{latex}</code>
    );
  }
  return (
    <div
      className={cn("math-scroll", className)}
      dangerouslySetInnerHTML={{ __html: result.html }}
    />
  );
}
