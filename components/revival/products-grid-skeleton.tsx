import { Skeleton } from "@/components/ui/skeleton"

export function ProductsGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border bg-card">
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-[75%]" />
            <Skeleton className="h-3 w-[50%]" />
            <Skeleton className="h-6 w-[33%]" />
          </div>
        </div>
      ))}
    </div>
  )
}
