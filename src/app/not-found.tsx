import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <p className="font-serif text-6xl italic">∄</p>
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        This page doesn’t exist, or the equation is private or was deleted.
      </p>
      <Button asChild>
        <Link href="/">Back to the editor</Link>
      </Button>
    </div>
  );
}
