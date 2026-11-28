import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

/**
 * One CodeMirror theme for both color schemes, driven entirely by CSS variables
 * (see `--cm-*` in globals.css). Because nothing depends on JS theme state, the
 * server and client render identical markup — no hydration mismatch, no flash.
 */
const base = EditorView.theme({
  "&": { backgroundColor: "transparent", color: "var(--foreground)", height: "100%" },
  ".cm-content": { caretColor: "var(--foreground)", padding: "8px 0" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--foreground)" },
  ".cm-gutters": {
    backgroundColor: "transparent",
    color: "var(--muted-foreground)",
    border: "none",
    borderRight: "1px solid var(--border)",
  },
  ".cm-activeLine": { backgroundColor: "var(--cm-active-line)" },
  ".cm-activeLineGutter": { backgroundColor: "var(--cm-active-line)", color: "var(--foreground)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": {
    backgroundColor: "var(--cm-selection) !important",
  },
  ".cm-matchingBracket": {
    backgroundColor: "var(--cm-selection)",
    outline: "1px solid var(--cm-bracket)",
  },
  ".cm-placeholder": { color: "var(--muted-foreground)" },
  ".cm-panels": { backgroundColor: "var(--popover)", color: "var(--popover-foreground)" },
  ".cm-searchMatch": { backgroundColor: "var(--cm-search)" },
});

const highlight = HighlightStyle.define([
  { tag: [t.tagName, t.standard(t.variableName)], color: "var(--cm-command)" },
  { tag: t.keyword, color: "var(--cm-keyword)", fontWeight: "500" },
  { tag: [t.atom, t.string], color: "var(--cm-atom)" },
  { tag: t.bracket, color: "var(--cm-bracket)" },
  { tag: t.number, color: "var(--cm-number)" },
  { tag: t.comment, color: "var(--muted-foreground)", fontStyle: "italic" },
  { tag: t.invalid, color: "var(--destructive)" },
]);

export const editorTheme = [base, syntaxHighlighting(highlight)];
