import { GlobeIcon, LockIcon, PlusIcon, SearchIcon, SigmaIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FadeInList } from "@/components/fade-in";
import { EquationCardActions } from "@/components/library/equation-card-actions";
import { Math } from "@/components/math";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listQuery } from "@/lib/validation";
import { equationsRepo } from "@/server/repositories";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "My equations", robots: { index: false } };

const dateFmt = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export default async function LibraryPage({ searchParams }: PageProps<"/library">) {
  const user = await requireUser("/library");
  const sp = await searchParams;
  const parsed = listQuery.safeParse({
    q: typeof sp.q === "string" ? sp.q : undefined,
    cursor: typeof sp.cursor === "string" ? sp.cursor : undefined,
  });
  const query = parsed.success ? parsed.data : listQuery.parse({});
  const page = await equationsRepo().list(user.id, query);

  const nextHref = page.nextCursor
    ? `/library?${new URLSearchParams({ ...(query.q ? { q: query.q } : {}), cursor: page.nextCursor })}`
    : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My equations</h1>
          <p className="text-sm text-muted-foreground">
            Everything you’ve saved, synced to your account.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <form action="/library" role="search" className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              type="search"
              defaultValue={query.q}
              placeholder="Search by title"
              aria-label="Search equations"
              className="w-56 pl-8"
            />
          </form>
          <Button asChild>
            <Link href="/">
              <PlusIcon /> New
            </Link>
          </Button>
        </div>
      </div>

      {page.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 rounded-xl border border-dashed p-12 text-center">
          <SigmaIcon className="size-8 text-muted-foreground" />
          <h2 className="font-medium">{query.q ? "No matches" : "No equations yet"}</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            {query.q
              ? `Nothing in your library matches “${query.q}”.`
              : "Write an equation in the editor and press Save to keep it here."}
          </p>
          <Button asChild variant="outline" className="mt-2">
            <Link href={query.q ? "/library" : "/"}>
              {query.q ? "Clear search" : "Open the editor"}
            </Link>
          </Button>
        </div>
      ) : (
        <FadeInList className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {page.items.map((eq) => (
            <article
              key={eq.id}
              className="group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md"
            >
              <Link
                href={`/edit/${eq.id}`}
                className="flex h-36 items-center justify-center overflow-hidden border-b px-4"
                aria-label={`Open ${eq.title}`}
              >
                <Math
                  latex={eq.latex}
                  displayMode={eq.displayMode}
                  className="max-w-full text-sm"
                />
              </Link>
              <div className="flex items-start gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-medium">{eq.title}</h2>
                  <p className="text-xs text-muted-foreground">
                    Updated{" "}
                    <time dateTime={eq.updatedAt}>{dateFmt.format(new Date(eq.updatedAt))}</time>
                  </p>
                </div>
                <Badge variant="secondary" className="gap-1">
                  {eq.visibility === "public" ? (
                    <GlobeIcon className="size-3" />
                  ) : (
                    <LockIcon className="size-3" />
                  )}
                  {eq.visibility === "public" ? "Public" : "Private"}
                </Badge>
                <EquationCardActions
                  id={eq.id}
                  title={eq.title}
                  latex={eq.latex}
                  isPublic={eq.visibility === "public"}
                />
              </div>
            </article>
          ))}
        </FadeInList>
      )}

      {(nextHref || query.cursor) && (
        <nav aria-label="Pagination" className="mt-8 flex justify-center gap-2">
          {query.cursor && (
            <Button asChild variant="outline">
              <Link href={query.q ? `/library?q=${encodeURIComponent(query.q)}` : "/library"}>
                Back to first page
              </Link>
            </Button>
          )}
          {nextHref && (
            <Button asChild variant="outline">
              <Link href={nextHref as never}>Next page</Link>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
