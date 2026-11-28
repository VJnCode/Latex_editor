import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12" aria-busy="true">
      <Skeleton className="h-[26rem] w-full max-w-sm rounded-xl" />
    </div>
  );
}
