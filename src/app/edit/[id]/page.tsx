import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorWorkspace } from "@/components/editor/editor-workspace";
import { equationId } from "@/lib/validation";
import { NotFoundError } from "@/server/equations";
import { equationsRepo } from "@/server/repositories";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Edit equation", robots: { index: false } };

export default async function EditPage({ params }: PageProps<"/edit/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/edit/${id}`);

  const parsed = equationId.safeParse(id);
  if (!parsed.success) notFound();

  const equation = await equationsRepo()
    .get(user.id, parsed.data)
    .catch((err: unknown) => {
      if (err instanceof NotFoundError) notFound();
      throw err;
    });

  return (
    <>
      <h1 className="sr-only">Editing {equation.title}</h1>
      {/* key: remount when navigating between equations so local state resets */}
      <EditorWorkspace key={equation.id} initial={equation} />
    </>
  );
}
