"use client"

import Link from "next/link"
import { ProductCard } from "@/components/revival/product-card"
import type { Product } from "@/lib/data"
import { Button } from "@/components/ui/button"
import { useCatalogProducts } from "@/hooks/use-catalog-products"

export function RecentlyViewedSection({
  ids,
  onQuickView,
}: {
  ids: string[]
  onQuickView?: (p: Product) => void
}) {
  const products = useCatalogProducts()
  const list = ids
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean) as Product[]

  if (list.length === 0) return null

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground">Recently viewed</h2>
          <p className="text-sm text-muted-foreground">Pick up where you left off</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/products">Browse all</Link>
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {list.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} onQuickView={onQuickView} />
        ))}
      </div>
    </section>
  )
}
