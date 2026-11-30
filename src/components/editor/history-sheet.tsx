"use client";

import {
  ArrowUpRightIcon,
  HistoryIcon,
  Loader2Icon,
  MonitorSmartphoneIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { listRevisionsAction, restoreRevisionAction } from "@/app/actions/equations";
import { Math } from "@/components/math";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { HistoryEntry } from "@/lib/local-history";
import { relativeTime } from "@/lib/relative-time";
import type { EquationDTO, RevisionDTO } from "@/server/equations";

export interface LoadableContent {
  latex: string;
  displayMode: boolean;
  title: string;
}

interface HistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Saved equation being edited — enables the server-side "Versions" tab. */
  equationId?: string;
  /** Bumped by the parent after each save so the version list refreshes. */
  revisionKey?: string;
  localEntries: HistoryEntry[];
  onLoad: (content: LoadableContent) => void;
  onRestored: (equation: EquationDTO) => void;
  onRemoveLocal: (id: string) => void;
  onClearLocal: () => void;
}

function EntryCard({
  latex,
  displayMode,
  heading,
  meta,
  badge,
  actions,
}: {
  latex: string;
  displayMode: boolean;
  heading: React.ReactNode;
  meta: React.ReactNode;
  badge?: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.2 }}
      className="group rounded-lg border bg-card p-3"
    >
      <div className="mb-2 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{heading}</p>
          <p className="truncate text-xs text-muted-foreground">{meta}</p>
        </div>
        {badge}
      </div>
      <div className="max-h-24 overflow-hidden rounded-md bg-muted/50 px-2 py-1 text-sm">
        <Math latex={latex} displayMode={displayMode} className="pointer-events-none" />
      </div>
      <div className="mt-2 flex justify-end gap-1">{actions}</div>
    </motion.li>
  );
}

function VersionsTab({
  equationId,
  revisionKey,
  onLoad,
  onRestored,
}: {
  equationId: string;
  revisionKey?: string;
  onLoad: HistorySheetProps["onLoad"];
  onRestored: HistorySheetProps["onRestored"];
}) {
  const [revisions, setRevisions] = useState<RevisionDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState<number | null>(null);
  const [, startTransition] = useTransition();

  const load = useCallback(() => {
    startTransition(async () => {
      const res = await listRevisionsAction(equationId);
      if (res.ok) {
        setRevisions(res.data);
        setError(null);
      } else {
        setError(res.error);
      }
    });
  }, [equationId]);

  useEffect(load, [load, revisionKey]);

  async function restore(version: number) {
    setRestoring(version);
    const res = await restoreRevisionAction(equationId, version);
    setRestoring(null);
    if (!res.ok) return void toast.error(res.error);
    onRestored(res.data);
    toast.success(`Restored version ${version}`);
    load();
  }

  if (error) return <p className="p-4 text-sm text-destructive">{error}</p>;
  if (!revisions) {
    return (
      <div className="space-y-3 p-1">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <ol className="space-y-3" aria-label="Saved versions">
      <AnimatePresence initial={false}>
        {revisions.map((rev, i) => (
          <EntryCard
            key={rev.id}
            latex={rev.latex}
            displayMode={rev.displayMode}
            heading={`Version ${rev.version} · ${rev.title}`}
            meta={
              <time dateTime={rev.createdAt} title={new Date(rev.createdAt).toLocaleString()}>
                {relativeTime(rev.createdAt)}
                {rev.message ? ` · ${rev.message}` : ""}
              </time>
            }
            badge={i === 0 ? <Badge variant="secondary">Current</Badge> : undefined}
            actions={
              i === 0 ? null : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      onLoad({ latex: rev.latex, displayMode: rev.displayMode, title: rev.title })
                    }
                  >
                    <ArrowUpRightIcon /> Open
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={restoring !== null}
                    onClick={() => restore(rev.version)}
                    aria-label={`Restore version ${rev.version}`}
                  >
                    {restoring === rev.version ? (
                      <Loader2Icon className="animate-spin" />
                    ) : (
                      <RotateCcwIcon />
                    )}
                    Restore
                  </Button>
                </>
              )
            }
          />
        ))}
      </AnimatePresence>
    </ol>
  );
}

function LocalTab({
  entries,
  onLoad,
  onRemove,
  onClear,
}: {
  entries: HistoryEntry[];
  onLoad: HistorySheetProps["onLoad"];
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-12 text-center text-sm text-muted-foreground">
        <MonitorSmartphoneIcon className="size-8 opacity-50" />
        <p>Equations you work on will appear here.</p>
        <p className="text-xs">Stored only in this browser.</p>
      </div>
    );
  }
  return (
    <>
      <ol className="space-y-3" aria-label="Recent equations on this device">
        <AnimatePresence initial={false}>
          {entries.map((e) => (
            <EntryCard
              key={e.id}
              latex={e.latex}
              displayMode={e.displayMode}
              heading={e.title || "Untitled equation"}
              meta={
                <time dateTime={new Date(e.at).toISOString()}>
                  {relativeTime(e.at)}
                  {e.equationId ? " · from your library" : ""}
                </time>
              }
              actions={
                <>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onRemove(e.id)}
                    aria-label="Remove from history"
                  >
                    <Trash2Icon />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      onLoad({ latex: e.latex, displayMode: e.displayMode, title: e.title })
                    }
                  >
                    <ArrowUpRightIcon /> Open
                  </Button>
                </>
              }
            />
          ))}
        </AnimatePresence>
      </ol>
      <Button variant="ghost" size="sm" className="mt-4 w-full" onClick={onClear}>
        Clear device history
      </Button>
    </>
  );
}

/** Side drawer with saved versions (server) and recent equations (this device). */
export function HistorySheet({
  open,
  onOpenChange,
  equationId,
  revisionKey,
  localEntries,
  onLoad,
  onRestored,
  onRemoveLocal,
  onClearLocal,
}: HistorySheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2">
            <HistoryIcon className="size-4" /> History
          </SheetTitle>
          <SheetDescription>
            {equationId
              ? "Every save is kept as a version you can open or restore."
              : "Recent equations from this device."}
          </SheetDescription>
        </SheetHeader>
        <Tabs
          defaultValue={equationId ? "versions" : "local"}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList className="mx-4 mt-3 grid grid-cols-2">
            <TabsTrigger value="versions" disabled={!equationId}>
              Versions
            </TabsTrigger>
            <TabsTrigger value="local">Recent</TabsTrigger>
          </TabsList>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <TabsContent value="versions">
              {equationId ? (
                <VersionsTab
                  equationId={equationId}
                  revisionKey={revisionKey}
                  onLoad={onLoad}
                  onRestored={onRestored}
                />
              ) : null}
            </TabsContent>
            <TabsContent value="local">
              <LocalTab
                entries={localEntries}
                onLoad={onLoad}
                onRemove={onRemoveLocal}
                onClear={onClearLocal}
              />
            </TabsContent>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
