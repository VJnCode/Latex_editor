"use client";

import { TriangleAlertIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { forwardRef, useDeferredValue, useRef } from "react";
import { renderLatex } from "@/lib/latex/render";

interface PreviewPanelProps {
  latex: string;
  displayMode: boolean;
  fontSize: number;
}

/**
 * Live KaTeX preview. Rendering is deferred so typing stays responsive on long input,
 * and the last valid render stays on screen while the user is mid-edit.
 * The forwarded ref points at the tight box around the math — that node is exported.
 */
export const PreviewPanel = forwardRef<HTMLDivElement, PreviewPanelProps>(function PreviewPanel(
  { latex, displayMode, fontSize },
  exportRef,
) {
  const deferred = useDeferredValue(latex);
  const lastGood = useRef<string>("");
  const result = deferred.trim() ? renderLatex(deferred, { displayMode, output: "html" }) : null;
  if (result?.ok) lastGood.current = result.html;
  const html = result === null ? "" : result.ok ? result.html : lastGood.current;
  const error = result && !result.ok ? result.error : null;

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div
        className="math-scroll flex flex-1 items-center justify-center overflow-auto p-6"
        aria-live="polite"
        aria-label="Rendered equation"
      >
        {html ? (
          <div
            ref={exportRef}
            data-testid="preview-output"
            className={error ? "opacity-40 transition-opacity" : "transition-opacity"}
            style={{ fontSize, padding: "0.75em 1em" }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Your equation will appear here.</p>
        )}
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-3 bottom-3 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
            <span className="font-mono break-words">{error}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
