import { EditorWorkspace } from "@/components/editor/editor-workspace";

/** The editor is fully static: it prerenders into the shell and hydrates instantly. */
export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">Equa — LaTeX equation editor</h1>
      <EditorWorkspace />
    </>
  );
}
