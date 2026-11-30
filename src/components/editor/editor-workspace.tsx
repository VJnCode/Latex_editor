"use client";

import {
  CheckIcon,
  ClipboardCopyIcon,
  CodeIcon,
  DownloadIcon,
  FileCodeIcon,
  GlobeIcon,
  HistoryIcon,
  ImageIcon,
  LinkIcon,
  Loader2Icon,
  LockIcon,
  PlusIcon,
  SaveIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  createEquationAction,
  updateEquationAction,
  type ActionResult,
} from "@/app/actions/equations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { modKeyLabel, useHotkeys } from "@/hooks/use-hotkeys";
import { useSession } from "@/lib/auth-client";
import { copyImageToClipboard, copyText, exportImage } from "@/lib/export";
import { toMathML } from "@/lib/latex/render";
import {
  HISTORY_KEY,
  loadHistory,
  recordEntry,
  saveHistory,
  type HistoryEntry,
} from "@/lib/local-history";
import { buildShareUrl, readShareFromHash } from "@/lib/share";
import { LATEX_MAX_LENGTH, TITLE_MAX_LENGTH } from "@/lib/validation";
import type { EquationDTO } from "@/server/equations";
import { HistorySheet, type LoadableContent } from "./history-sheet";
import { LatexEditor, type LatexEditorHandle } from "./latex-editor";
import { PreviewPanel } from "./preview-panel";
import { SaveDialog } from "./save-dialog";
import { SymbolPalette } from "./symbol-palette";

const DRAFT_KEY = "equa:draft:v1";
const DEFAULT_LATEX = "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}";

interface Draft {
  latex: string;
  displayMode: boolean;
  title: string;
}

function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (typeof d?.latex !== "string" || d.latex.length > LATEX_MAX_LENGTH) return null;
    return { latex: d.latex, displayMode: d.displayMode !== false, title: String(d.title ?? "") };
  } catch {
    return null;
  }
}

function Panel({
  title,
  actions,
  children,
  className,
}: {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      aria-label={title}
      className={`flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card shadow-xs ${className ?? ""}`}
    >
      <header className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
        <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {title}
        </h2>
        <div className="ml-auto flex items-center gap-1">{actions}</div>
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </motion.section>
  );
}

export function EditorWorkspace({ initial }: { initial?: EquationDTO }) {
  const router = useRouter();
  const { data: session } = useSession();

  const [latex, setLatex] = useState(initial?.latex ?? DEFAULT_LATEX);
  const [displayMode, setDisplayMode] = useState(initial?.displayMode ?? true);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [visibility, setVisibility] = useState(initial?.visibility ?? "private");
  const [fontSize, setFontSize] = useState(32);
  const [savedSnapshot, setSavedSnapshot] = useState(
    initial ? JSON.stringify([initial.latex, initial.displayMode, initial.title]) : null,
  );
  const [saving, setSaving] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [localHistory, setLocalHistory] = useState<HistoryEntry[]>([]);
  const [revisionKey, setRevisionKey] = useState(initial?.updatedAt);

  const editorRef = useRef<LatexEditorHandle>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  /** Set when content is replaced wholesale (opened/restored) so history starts a new entry. */
  const startFreshEntry = useRef(false);

  const isSaved = Boolean(initial);
  const dirty = isSaved && savedSnapshot !== JSON.stringify([latex, displayMode, title]);
  const tooLong = latex.length > LATEX_MAX_LENGTH;

  // Restore a shared link (#eq=…) or the local draft after hydration (never on the server).
  useEffect(() => {
    if (!initial) {
      const shared = readShareFromHash(window.location.hash);
      const source = shared ?? loadDraft();
      if (shared) history.replaceState(null, "", window.location.pathname + window.location.search);
      if (source) {
        /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from browser-only storage */
        setLatex(source.latex);
        setDisplayMode(source.displayMode);
        if ("title" in source) setTitle((source as Draft).title);
      }
    }
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [initial]);

  // Autosave unsaved work locally so nothing is lost on refresh or sign-in.
  useEffect(() => {
    if (!hydrated || initial) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ latex, displayMode, title }));
      } catch {
        /* storage full or disabled — non-fatal */
      }
    }, 400);
    return () => clearTimeout(id);
  }, [latex, displayMode, title, hydrated, initial]);

  // Device history: record the current equation once typing settles. Reads storage fresh
  // each time so several open tabs merge instead of overwriting each other.
  useEffect(() => {
    if (!hydrated) return;
    if (!initial && latex === DEFAULT_LATEX) return;
    const id = setTimeout(() => {
      const next = recordEntry(
        loadHistory(),
        { latex, displayMode, title, equationId: initial?.id },
        Date.now(),
        { fresh: startFreshEntry.current },
      );
      startFreshEntry.current = false;
      saveHistory(next);
      setLocalHistory(next);
    }, 1500);
    return () => clearTimeout(id);
  }, [latex, displayMode, title, hydrated, initial]);

  // Keep the history list in sync with other tabs.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial read of browser-only storage
    setLocalHistory(loadHistory());
    const onStorage = (e: StorageEvent) => {
      if (e.key === HISTORY_KEY) setLocalHistory(loadHistory());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const updateLocalHistory = (fn: (list: HistoryEntry[]) => HistoryEntry[]) => {
    const next = fn(loadHistory());
    saveHistory(next);
    setLocalHistory(next);
  };

  function loadContent(content: LoadableContent) {
    startFreshEntry.current = true;
    setLatex(content.latex);
    setDisplayMode(content.displayMode);
    if (content.title) setTitle(content.title);
    setHistoryOpen(false);
    toast.success("Opened in the editor", {
      description: isSaved ? "Save to keep it as a new version." : undefined,
    });
  }

  function applyRestored(eq: EquationDTO) {
    startFreshEntry.current = true;
    setLatex(eq.latex);
    setDisplayMode(eq.displayMode);
    setTitle(eq.title);
    setSavedSnapshot(JSON.stringify([eq.latex, eq.displayMode, eq.title]));
    setRevisionKey(eq.updatedAt);
  }

  // Warn before leaving with unsaved changes to a library equation.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const insert = useCallback((snippet: string) => editorRef.current?.insert(snippet), []);

  const handleResult = <T,>(res: ActionResult<T>): res is { ok: true; data: T } => {
    if (res.ok) return true;
    if (res.code === "UNAUTHORIZED") {
      toast.error("Your session expired", {
        action: { label: "Sign in", onClick: () => router.push("/sign-in") },
      });
    } else {
      toast.error(res.error);
    }
    return false;
  };

  async function save() {
    if (tooLong) return void toast.error(`LaTeX is limited to ${LATEX_MAX_LENGTH} characters.`);
    if (!latex.trim()) return void toast.error("Nothing to save yet.");
    if (!session) {
      toast("Sign in to save equations to your library", {
        description: "Your draft is kept on this device.",
        action: { label: "Sign in", onClick: () => router.push("/sign-in?next=/") },
      });
      return;
    }
    if (!initial) return setSaveOpen(true);

    setSaving(true);
    const res = await updateEquationAction(initial.id, {
      latex,
      displayMode,
      title: title.trim() || "Untitled equation",
    });
    setSaving(false);
    if (handleResult(res)) {
      setSavedSnapshot(JSON.stringify([res.data.latex, res.data.displayMode, res.data.title]));
      setTitle(res.data.title);
      setRevisionKey(res.data.updatedAt);
      toast.success("Saved");
    }
  }

  async function createFromDialog(values: { title: string; visibility: "private" | "public" }) {
    const res = await createEquationAction({ ...values, latex, displayMode });
    if (handleResult(res)) {
      localStorage.removeItem(DRAFT_KEY);
      setSaveOpen(false);
      toast.success("Saved to your library");
      router.replace(`/edit/${res.data.id}`);
    }
  }

  async function toggleVisibility() {
    if (!initial) return;
    const next = visibility === "public" ? "private" : "public";
    const res = await updateEquationAction(initial.id, { visibility: next });
    if (handleResult(res)) {
      setVisibility(next);
      toast.success(next === "public" ? "Equation is now public" : "Equation is now private");
    }
  }

  const withToast = async (fn: () => Promise<unknown>, success: string) => {
    try {
      await fn();
      toast.success(success);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  const exportNode = () => {
    if (!exportRef.current) throw new Error("Fix the LaTeX errors before exporting");
    return exportRef.current;
  };
  const filename = title || "equation";

  const actions = {
    copyLatex: () => withToast(() => copyText(latex), "LaTeX copied"),
    copyMathML: () =>
      withToast(async () => {
        const mathml = toMathML(latex, displayMode);
        if (!mathml) throw new Error("Fix the LaTeX errors before copying MathML");
        await copyText(mathml);
      }, "MathML copied — paste into Word or Google Docs"),
    copyImage: () =>
      withToast(
        () => copyImageToClipboard(exportNode(), { background: "#ffffff" }),
        "Image copied",
      ),
    copyShareLink: () =>
      withToast(
        () => copyText(buildShareUrl(window.location.origin, { latex, displayMode })),
        "Share link copied",
      ),
    copyPublicLink: () =>
      withToast(() => copyText(`${window.location.origin}/e/${initial?.id}`), "Public link copied"),
    png: (background: string | null) =>
      withToast(() => exportImage(exportNode(), "png", filename, { background }), "PNG downloaded"),
    svg: () =>
      withToast(
        () => exportImage(exportNode(), "svg", filename, { background: null }),
        "SVG downloaded",
      ),
  };

  const mod = hydrated ? modKeyLabel() : "Ctrl";
  useHotkeys([
    { combo: "mod+s", handler: () => void save() },
    { combo: "mod+shift+c", handler: () => void actions.copyLatex() },
    { combo: "mod+shift+e", handler: () => void actions.png("#ffffff") },
    { combo: "/", handler: () => searchRef.current?.focus() },
    { combo: "mod+shift+h", handler: () => setHistoryOpen((o) => !o) },
  ]);

  return (
    <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-3 p-3 sm:p-4 lg:h-[calc(100dvh-3.5rem)]">
      {/* ── Toolbar ─────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={TITLE_MAX_LENGTH}
          placeholder="Untitled equation"
          aria-label="Equation title"
          className="h-9 max-w-xs border-transparent bg-transparent text-base font-medium shadow-none hover:border-input focus-visible:border-input dark:bg-transparent"
        />
        {isSaved && (
          <Badge variant={visibility === "public" ? "default" : "secondary"} className="gap-1">
            {visibility === "public" ? (
              <GlobeIcon className="size-3" />
            ) : (
              <LockIcon className="size-3" />
            )}
            {visibility === "public" ? "Public" : "Private"}
          </Badge>
        )}
        {isSaved && (
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {saving ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
          </span>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {isSaved && (
            <Button variant="ghost" size="sm" onClick={() => router.push("/")}>
              <PlusIcon /> New
            </Button>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={() => setHistoryOpen(true)}>
                <HistoryIcon /> History
              </Button>
            </TooltipTrigger>
            <TooltipContent>History ({mod}⇧H)</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <ClipboardCopyIcon /> Copy
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuItem onSelect={actions.copyLatex}>
                <CodeIcon /> LaTeX source
                <DropdownMenuShortcut>{mod}⇧C</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={actions.copyMathML}>
                <FileCodeIcon /> MathML (Word, Docs)
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={actions.copyImage}>
                <ImageIcon /> Image
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={actions.copyShareLink}>
                <LinkIcon /> Share link (no account needed)
              </DropdownMenuItem>
              {isSaved && visibility === "public" && (
                <DropdownMenuItem onSelect={actions.copyPublicLink}>
                  <GlobeIcon /> Public page link
                </DropdownMenuItem>
              )}
              {isSaved && (
                <DropdownMenuItem onSelect={toggleVisibility}>
                  {visibility === "public" ? <LockIcon /> : <GlobeIcon />}
                  {visibility === "public" ? "Make private" : "Publish public page"}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <DownloadIcon /> Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Download image</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => actions.png("#ffffff")}>
                PNG — white background
                <DropdownMenuShortcut>{mod}⇧E</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => actions.png(null)}>
                PNG — transparent
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={actions.svg}>SVG — vector</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="sm" onClick={save} disabled={saving || (isSaved && !dirty)}>
                {saving ? (
                  <Loader2Icon className="animate-spin" />
                ) : isSaved && !dirty ? (
                  <CheckIcon />
                ) : (
                  <SaveIcon />
                )}
                {isSaved && !dirty ? "Saved" : "Save"}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Save ({mod}S)</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* ── Workspace ───────────────────────────────────────── */}
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(18rem,22rem)_1fr] lg:grid-rows-1">
        <Panel title="Symbols" className="order-3 h-[22rem] lg:order-none lg:h-auto">
          <SymbolPalette ref={searchRef} onInsert={insert} />
        </Panel>

        <div className="order-1 grid min-h-0 gap-3 lg:order-none lg:grid-rows-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <Panel
            title="Preview"
            className="min-h-[14rem]"
            actions={
              <>
                <ToggleGroup
                  type="single"
                  size="sm"
                  variant="outline"
                  value={displayMode ? "display" : "inline"}
                  onValueChange={(v) => v && setDisplayMode(v === "display")}
                  aria-label="Math style"
                >
                  <ToggleGroupItem value="display" className="px-2 text-xs">
                    Display
                  </ToggleGroupItem>
                  <ToggleGroupItem value="inline" className="px-2 text-xs">
                    Inline
                  </ToggleGroupItem>
                </ToggleGroup>
                <div className="hidden w-28 items-center gap-2 pl-2 sm:flex">
                  <Slider
                    min={16}
                    max={72}
                    step={2}
                    value={[fontSize]}
                    onValueChange={([v]) => setFontSize(v)}
                    aria-label="Preview size"
                  />
                </div>
              </>
            }
          >
            <PreviewPanel
              ref={exportRef}
              latex={latex}
              displayMode={displayMode}
              fontSize={fontSize}
            />
          </Panel>

          <Panel
            title="LaTeX"
            className="min-h-[12rem]"
            actions={
              <span
                className={`font-mono text-[11px] tabular-nums ${tooLong ? "text-destructive" : "text-muted-foreground"}`}
              >
                {latex.length.toLocaleString()} / {LATEX_MAX_LENGTH.toLocaleString()}
              </span>
            }
          >
            <LatexEditor ref={editorRef} value={latex} onChange={setLatex} />
          </Panel>
        </div>
      </div>

      <HistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        equationId={initial?.id}
        revisionKey={revisionKey}
        localEntries={localHistory}
        onLoad={loadContent}
        onRestored={applyRestored}
        onRemoveLocal={(id) => updateLocalHistory((list) => list.filter((e) => e.id !== id))}
        onClearLocal={() => updateLocalHistory(() => [])}
      />

      <SaveDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        defaultTitle={title || "Untitled equation"}
        onSave={createFromDialog}
      />
    </div>
  );
}
