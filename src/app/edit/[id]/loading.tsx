import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-3 p-3 sm:p-4 lg:h-[calc(100dvh-3.5rem)]">
      <div className="flex items-center gap-2">
        <Skeleton className="h-9 w-64" />
        <div className="ml-auto flex gap-2">
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-7 w-20" />
        </div>
      </div>
      <div className="grid flex-1 gap-3 lg:grid-cols-[22rem_1fr]">
        <Skeleton className="h-80 rounded-xl lg:h-auto" />
        <div className="grid gap-3 lg:grid-rows-2">
          <Skeleton className="h-56 rounded-xl lg:h-auto" />
          <Skeleton className="h-48 rounded-xl lg:h-auto" />
        </div>
      </div>
    </div>
  );
}
