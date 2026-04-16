"use client"

import Link from "next/link"
import { Star, Heart, Flame, Eye } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Product } from "@/lib/data"
import { formatPrice } from "@/lib/data"
import { ProductImage } from "@/components/revival/product-image"
import { useWishlistIds } from "@/hooks/use-wishlist-ids"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export function ProductCard({
  product,
  onQuickView,
}: {
  product: Product
  onQuickView?: (product: Product) => void
}) {
  const { has, toggle } = useWishlistIds()
  const inWishlist = has(product.id)

  return (
    <Link href={`/products/${product.id}`} className="group block">
      <div className="overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:shadow-lg">
        {/* Image */}
        <div className="relative aspect-square overflow-hidden bg-secondary">
          <ProductImage
            product={product}
            className="transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
          />

          {/* Discount badge */}
          <div className="absolute left-2 top-2">
            <Badge className="bg-revival-orange text-accent-foreground font-semibold">
              {product.discount}% OFF
            </Badge>
          </div>

          {/* Verified badge */}
          {product.verified && (
            <div className="absolute right-2 top-2">
              <Badge variant="outline" className="max-w-[9.5rem] border-revival-badge-green bg-card/90 text-revival-badge-green text-[9px] gap-0.5 leading-tight">
                <Flame className="h-3 w-3 shrink-0" />
                Verified listing
              </Badge>
            </div>
          )}

          <div className="absolute bottom-2 right-2 flex gap-1">
            {onQuickView && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card touch-manipulation"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onQuickView(product)
                }}
              >
                <Eye className="h-4 w-4" />
                <span className="sr-only">Quick view</span>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card touch-manipulation"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                const added = !inWishlist
                toggle(product.id)
                toast.message(added ? "Saved to wishlist" : "Removed from wishlist", {
                  description: "Open Wishlist (log in to see the list).",
                })
              }}
            >
              <Heart
                className={cn("h-4 w-4", inWishlist && "fill-revival-orange text-revival-orange")}
              />
              <span className="sr-only">Add to wishlist</span>
            </Button>
          </div>
        </div>

        {/* Details */}
        <div className="p-3">
          <h3 className="line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-revival-deep-blue">
            {product.name}
          </h3>

          <div className="mt-1.5 flex items-center gap-1.5">
            <div className="flex items-center gap-0.5 rounded bg-revival-badge-green px-1.5 py-0.5 text-xs font-semibold text-primary-foreground">
              {product.rating}
              <Star className="h-2.5 w-2.5 fill-current" />
            </div>
            <span className="text-xs text-muted-foreground">
              ({product.reviews.toLocaleString()})
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-bold text-foreground">
              {formatPrice(product.sellingPrice)}
            </span>
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(product.mrp)}
            </span>
          </div>

          <p className="mt-1 text-xs text-muted-foreground">
            {product.city} &middot; {product.stock} left
          </p>
        </div>
      </div>
    </Link>
  )
}
