import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6" aria-busy="true">
      <Skeleton className="h-9 w-80" />
      <Skeleton className="mt-2 h-4 w-48" />
      <Skeleton className="mt-6 h-64 rounded-xl" />
      <Skeleton className="mt-6 h-24 rounded-lg" />
    </div>
  );
}
