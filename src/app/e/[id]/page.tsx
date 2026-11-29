import { PencilIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CopyButton } from "@/components/copy-button";
import { Math } from "@/components/math";
import { Button } from "@/components/ui/button";
import { encodeShare } from "@/lib/share";
import { site } from "@/lib/site";
import { equationId } from "@/lib/validation";
import { equationsRepo } from "@/server/repositories";

/** Deduplicated between generateMetadata and the page within one request. */
const getPublicEquation = cache(async (id: string) => {
  const parsed = equationId.safeParse(id);
  return parsed.success ? equationsRepo().getPublic(parsed.data) : null;
});

export async function generateMetadata({ params }: PageProps<"/e/[id]">): Promise<Metadata> {
  const eq = await getPublicEquation((await params).id);
  if (!eq) return { title: "Equation not found", robots: { index: false } };
  return {
    title: eq.title,
    description: `${eq.title} by ${eq.author.name} — ${eq.latex.slice(0, 140)}`,
    alternates: { canonical: `/e/${eq.id}` },
  };
}

export default async function PublicEquationPage({ params }: PageProps<"/e/[id]">) {
  const eq = await getPublicEquation((await params).id);
  if (!eq) notFound();

  const remixHref = `/#eq=${encodeShare({ latex: eq.latex, displayMode: eq.displayMode })}`;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-10 sm:px-6">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">{eq.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Shared by {eq.author.name} ·{" "}
          <time dateTime={eq.updatedAt}>
            {new Date(eq.updatedAt).toLocaleDateString("en", { dateStyle: "long" })}
          </time>
        </p>
      </header>

      <div className="flex min-h-64 items-center justify-center rounded-xl border bg-card p-8 shadow-xs">
        <Math latex={eq.latex} displayMode={eq.displayMode} className="max-w-full text-2xl" />
      </div>

      <section aria-labelledby="source-heading" className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h2
            id="source-heading"
            className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
          >
            LaTeX source
          </h2>
          <div className="flex gap-2">
            <CopyButton text={eq.latex} label="Copy LaTeX" />
            <Button asChild size="sm">
              <a href={remixHref}>
                <PencilIcon /> Open in editor
              </a>
            </Button>
          </div>
        </div>
        <pre className="overflow-x-auto rounded-lg bg-muted p-4 font-mono text-sm break-all whitespace-pre-wrap">
          {eq.latex}
        </pre>
      </section>

      <p className="mt-10 text-center text-sm text-muted-foreground">
        Made with{" "}
        <Link href="/" className="text-foreground underline underline-offset-4">
          {site.name}
        </Link>
      </p>
    </div>
  );
}
