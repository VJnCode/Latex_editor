"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { forwardRef, memo, useDeferredValue, useState } from "react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { renderLatex } from "@/lib/latex/render";
import { SYMBOL_CATEGORIES, searchSymbols, type LatexSymbol } from "@/lib/latex/symbols";
import { cn } from "@/lib/utils";

// Rendering ~250 KaTeX symbols is cheap once; cache the HTML for the session.
const htmlCache = new Map<string, string>();
function symbolHtml(latex: string) {
  let html = htmlCache.get(latex);
  if (html === undefined) {
    const r = renderLatex(latex, { displayMode: false, output: "html" });
    html = r.ok ? r.html : latex;
    htmlCache.set(latex, html);
  }
  return html;
}

const SymbolButton = memo(function SymbolButton({
  symbol,
  onInsert,
}: {
  symbol: LatexSymbol;
  onInsert: (snippet: string) => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => onInsert(symbol.insert)}
          aria-label={`Insert ${symbol.label}`}
          className="palette-symbol grid h-11 min-w-0 place-items-center overflow-hidden rounded-md border border-transparent px-1 transition-colors hover:border-border hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:scale-95"
        >
          <span
            aria-hidden
            className="pointer-events-none max-w-full truncate"
            dangerouslySetInnerHTML={{ __html: symbolHtml(symbol.preview ?? symbol.insert) }}
          />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="flex flex-col items-start gap-0.5">
        <span className="font-medium capitalize">{symbol.label}</span>
        <code className="font-mono text-[11px] opacity-80">{symbol.insert}</code>
      </TooltipContent>
    </Tooltip>
  );
});

function SymbolGrid({
  symbols,
  onInsert,
  gridKey,
}: {
  symbols: LatexSymbol[];
  onInsert: (s: string) => void;
  gridKey: string;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={gridKey}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.15 }}
        className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1 p-2"
      >
        {symbols.map((s) => (
          <SymbolButton key={s.id} symbol={s} onInsert={onInsert} />
        ))}
      </motion.div>
    </AnimatePresence>
  );
}

export const SymbolPalette = forwardRef<HTMLInputElement, { onInsert: (snippet: string) => void }>(
  function SymbolPalette({ onInsert }, searchRef) {
    const [category, setCategory] = useState(SYMBOL_CATEGORIES[0].id);
    const [query, setQuery] = useState("");
    const deferredQuery = useDeferredValue(query);
    const searching = deferredQuery.trim().length > 0;
    const results = searching ? searchSymbols(deferredQuery) : [];
    const active = SYMBOL_CATEGORIES.find((c) => c.id === category) ?? SYMBOL_CATEGORIES[0];

    return (
      <section aria-label="Symbol palette" className="flex h-full min-h-0 flex-col">
        <div className="p-2 pb-0">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQuery("")}
              placeholder="Search symbols…  ( / )"
              aria-label="Search symbols"
              className="pl-8"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-4" />
              </button>
            )}
          </div>
        </div>

        {!searching && (
          <div
            role="tablist"
            aria-label="Symbol categories"
            className="flex flex-wrap gap-1 border-b p-2"
          >
            {SYMBOL_CATEGORIES.map((c) => {
              const selected = c.id === category;
              return (
                <button
                  key={c.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls="palette-panel"
                  onClick={() => setCategory(c.id)}
                  className={cn(
                    "relative isolate rounded-md px-2 py-1 text-xs font-medium transition-colors",
                    selected
                      ? "text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId="palette-tab"
                      className="absolute inset-0 -z-10 rounded-md bg-primary"
                      transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                    />
                  )}
                  {c.label}
                </button>
              );
            })}
          </div>
        )}

        <ScrollArea className="min-h-0 flex-1">
          <div id="palette-panel" role={searching ? "region" : "tabpanel"} aria-live="polite">
            {searching ? (
              results.length ? (
                <SymbolGrid gridKey={`q:${deferredQuery}`} symbols={results} onInsert={onInsert} />
              ) : (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  No symbols match “{deferredQuery}”.
                </p>
              )
            ) : (
              <SymbolGrid gridKey={active.id} symbols={active.symbols} onInsert={onInsert} />
            )}
          </div>
        </ScrollArea>
      </section>
    );
  },
);
