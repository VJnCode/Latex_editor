"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Hook point for an error-reporting service (Sentry, Datadog, …).
    console.error(error);
  }, [error]);

  const digest = (error as { digest?: string } | null)?.digest;

  return (
    <div
      role="alert"
      className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center"
    >
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        An unexpected error occurred. Your local draft is safe.
        {digest && <span className="mt-1 block font-mono text-xs">Reference: {digest}</span>}
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
