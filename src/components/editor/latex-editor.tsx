"use client";

import { StreamLanguage } from "@codemirror/language";
import { stex } from "@codemirror/legacy-modes/mode/stex";
import { EditorView, placeholder } from "@codemirror/view";
import CodeMirror from "@uiw/react-codemirror";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { computeSnippetEdit } from "@/lib/latex/insert";
import { editorTheme } from "./editor-theme";

export interface LatexEditorHandle {
  /** Insert a palette snippet at the cursor (wrapping any selection). */
  insert: (snippet: string) => void;
  focus: () => void;
}

interface LatexEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const latexLanguage = StreamLanguage.define(stex);

export const LatexEditor = forwardRef<LatexEditorHandle, LatexEditorProps>(function LatexEditor(
  { value, onChange },
  ref,
) {
  const viewRef = useRef<EditorView | null>(null);
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useImperativeHandle(ref, () => ({
    insert(snippet) {
      const view = viewRef.current;
      if (!view) {
        // Editor not mounted yet — append so the click is never lost.
        const doc = valueRef.current;
        const edit = computeSnippetEdit(doc, doc.length, doc.length, snippet);
        onChange(doc + edit.insert);
        return;
      }
      const { from, to } = view.state.selection.main;
      const edit = computeSnippetEdit(view.state.doc.toString(), from, to, snippet);
      view.dispatch({
        changes: { from: edit.from, to: edit.to, insert: edit.insert },
        selection: edit.selection,
        scrollIntoView: true,
        userEvent: "input.palette",
      });
      view.focus();
    },
    focus() {
      viewRef.current?.focus();
    },
  }));

  const extensions = useMemo(
    () => [
      latexLanguage,
      EditorView.lineWrapping,
      placeholder("Type LaTeX here, e.g. \\frac{a}{b} — or pick symbols from the palette"),
      EditorView.contentAttributes.of({
        "aria-label": "LaTeX source",
        "aria-multiline": "true",
        spellcheck: "false",
      }),
    ],
    [],
  );

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      onCreateEditor={(view) => {
        viewRef.current = view;
      }}
      theme={editorTheme}
      extensions={extensions}
      basicSetup={{
        lineNumbers: true,
        foldGutter: false,
        highlightActiveLine: true,
        autocompletion: false,
        bracketMatching: true,
        closeBrackets: true,
        searchKeymap: true,
      }}
      className="h-full text-sm"
      height="100%"
    />
  );
});
