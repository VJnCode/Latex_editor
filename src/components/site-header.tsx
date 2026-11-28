import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/server/session";
import { NavLinks, NavLinksFallback } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

async function UserSlot() {
  const user = await getCurrentUser();
  return <UserMenu user={user} />;
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-screen-2xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span
            aria-hidden
            className="grid size-7 place-items-center rounded-md bg-primary font-serif text-lg text-primary-foreground italic"
          >
            ∑
          </span>
          <span className="hidden sm:inline">Equation Editor</span>
        </Link>
        <Suspense fallback={<NavLinksFallback />}>
          <NavLinks />
        </Suspense>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          {/* Session is request data: stream it in without blocking the static shell. */}
          <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
            <UserSlot />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
