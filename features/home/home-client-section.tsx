"use client"

import { useState } from "react"
import { ProductCard } from "@/components/revival/product-card"
import type { Product } from "@/lib/data"
import { ProductQuickView } from "@/features/products/product-quick-view"
import { RecentlyViewedSection } from "@/features/products/recently-viewed-section"
import { useRecentlyViewed } from "@/hooks/use-recently-viewed"
import { useCatalogProducts } from "@/hooks/use-catalog-products"

export function HomeClientSection() {
  const products = useCatalogProducts()
  const { ids } = useRecentlyViewed()
  const [qv, setQv] = useState<Product | null>(null)

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Catalog</h2>
            <p className="mt-1 text-sm text-muted-foreground">Open quick view for a short preview modal</p>
          </div>
        </div>
        {products.length === 0 ? (
          <div className="rounded-xl border border-border bg-secondary/20 py-14 text-center">
            <p className="text-sm text-muted-foreground">New arrivals will appear here soon.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onQuickView={setQv} />
            ))}
          </div>
        )}
      </section>
      <RecentlyViewedSection ids={ids} onQuickView={setQv} />
      <ProductQuickView product={qv} open={!!qv} onOpenChange={(o) => !o && setQv(null)} />
    </>
  )
}
