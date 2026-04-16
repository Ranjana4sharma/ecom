"use client"

import Link from "next/link"
import { Flame } from "lucide-react"
import { useCatalogProducts } from "@/hooks/use-catalog-products"
import { Button } from "@/components/ui/button"
import { ProductCard } from "./product-card"

export function FlashDeals() {
  const products = useCatalogProducts()
  const topDeals = products.filter((p) => p.discount >= 50).slice(0, 4)

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-revival-orange">
            <Flame className="h-5 w-5 text-accent-foreground" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground">Deep discount picks</h2>
            <p className="text-sm text-muted-foreground">Listings with 50% or more off MRP</p>
          </div>
        </div>
      </div>

      {topDeals.length === 0 ? (
        <div className="rounded-xl border border-border bg-secondary/20 py-14 text-center">
          <p className="text-sm text-muted-foreground">No deep-discount picks right now.</p>
          <Button className="mt-4 bg-revival-orange text-accent-foreground hover:bg-revival-orange/90" asChild>
            <Link href="/products">Browse products</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {topDeals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  )
}
