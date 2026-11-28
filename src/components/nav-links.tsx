"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Editor", match: (p: string) => p === "/" || p.startsWith("/edit") },
  { href: "/library", label: "Library", match: (p: string) => p.startsWith("/library") },
] as const;

/** Rendered into the static shell; the active-state version streams in on dynamic routes. */
export function NavLinksFallback() {
  return (
    <nav aria-label="Main" className="flex items-center gap-1 text-sm">
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-1 text-sm">
      {LINKS.map((link) => {
        const active = link.match(pathname);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative isolate rounded-md px-3 py-1.5 transition-colors",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="nav-active"
                className="absolute inset-0 -z-10 rounded-md bg-muted"
                transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
              />
            )}
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
