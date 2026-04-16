"use client"

import Link from "next/link"
import Image from "next/image"
import { Header } from "@/components/revival/header"
import { Footer } from "@/components/revival/footer"
import { LoginGate } from "@/components/revival/login-gate"
import { useCustomerSession } from "@/hooks/use-customer-session"
import { useWishlistIds } from "@/hooks/use-wishlist-ids"
import { useCatalogProducts } from "@/hooks/use-catalog-products"
import { formatPrice } from "@/lib/data"
import { Button } from "@/components/ui/button"
import { Heart, ShoppingBag } from "lucide-react"
import { useMemo } from "react"

export default function WishlistPage() {
  const { isLoggedIn } = useCustomerSession()
  const { ids, remove } = useWishlistIds()
  const products = useCatalogProducts()

  const items = useMemo(() => {
    const set = new Set(ids)
    return products.filter((p) => set.has(p.id))
  }, [products, ids])

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <h1 className="text-2xl font-bold text-foreground">Wishlist</h1>
          <p className="mt-1 text-sm text-muted-foreground">Saved products for later</p>

          {!isLoggedIn ? (
            <LoginGate
              title="Sign in to see your wishlist"
              description="Your saved items are stored in this browser. Log in so we only show this list to you on this device."
              nextPath="/wishlist"
            />
          ) : ids.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
              <Heart className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-4 font-medium text-foreground">Your wishlist is empty</p>
              <p className="mt-1 text-sm text-muted-foreground">Tap the heart on a product to save it here.</p>
              <Button className="mt-6 bg-revival-orange text-accent-foreground" asChild>
                <Link href="/products">Explore products</Link>
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="mt-10 rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
              Some saved items are no longer in the catalog.{" "}
              <button
                type="button"
                className="text-revival-orange underline"
                onClick={() => {
                  const valid = new Set(products.map((p) => p.id))
                  ids.filter((id) => !valid.has(id)).forEach((id) => remove(id))
                }}
              >
                Remove missing products
              </button>
            </div>
          ) : (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => (
                <li
                  key={p.id}
                  className="group flex overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
                >
                  <Link href={`/products/${p.id}`} className="relative h-28 w-28 shrink-0 bg-secondary">
                    <Image
                      src={p.image}
                      alt={p.name}
                      fill
                      className="object-cover"
                      sizes="112px"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between p-3">
                    <div>
                      <Link href={`/products/${p.id}`} className="line-clamp-2 text-sm font-medium hover:text-revival-orange">
                        {p.name}
                      </Link>
                      <p className="mt-1 text-sm font-semibold text-foreground">{formatPrice(p.sellingPrice)}</p>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" variant="outline" className="text-destructive" onClick={() => remove(p.id)}>
                        Remove
                      </Button>
                      <Button size="sm" className="bg-revival-deep-blue text-primary-foreground" asChild>
                        <Link href={`/products/${p.id}`}>
                          <ShoppingBag className="mr-1 h-3.5 w-3.5" />
                          View
                        </Link>
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
