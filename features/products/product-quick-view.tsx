"use client"

import Link from "next/link"
import { Eye, ShoppingCart, Star, Zap, ShieldCheck } from "lucide-react"
import type { Product } from "@/lib/data"
import { formatPrice } from "@/lib/data"
import { useRetailersCatalog } from "@/hooks/use-retailers-catalog"
import { getTrustForProduct } from "@/services/trust-display-service"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useCart } from "@/store/cart-context"
import { toast } from "sonner"
import { ProductImage } from "@/components/revival/product-image"

export function ProductQuickView({
  product,
  open,
  onOpenChange,
}: {
  product: Product | null
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const { addItem } = useCart()
  const retailers = useRetailersCatalog()
  if (!product) return null

  const trust = getTrustForProduct(product, retailers)
  const retailer = retailers.find((r) => r.id === product.retailerId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-start gap-2 pr-8">
            <Eye className="mt-1 h-5 w-5 shrink-0 text-revival-deep-blue" />
            <span className="line-clamp-2 text-left">{product.name}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="relative aspect-square overflow-hidden rounded-xl border bg-secondary">
            <ProductImage product={product} sizes="400px" className="bg-muted" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 to-transparent p-3 pt-12">
              <Badge className="bg-revival-badge-green/15 text-revival-badge-green">{trust.headline}</Badge>
              <p className="mt-1 text-xs text-muted-foreground">{product.category}</p>
            </div>
            <div className="absolute left-3 top-3">
              <Badge className="bg-revival-orange text-accent-foreground">{product.discount}% OFF</Badge>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 rounded bg-revival-badge-green px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                {product.rating}
                <Star className="h-3 w-3 fill-current" />
              </div>
              <span className="text-xs text-muted-foreground">
                {product.reviews.toLocaleString()} reviews
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-2xl font-bold">{formatPrice(product.sellingPrice)}</span>
              <span className="text-sm text-muted-foreground line-through">
                {formatPrice(product.mrp)}
              </span>
            </div>

            <div className="rounded-lg border bg-card/50 p-3 text-xs">
              <p className="font-medium text-foreground">Trust snapshot</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-muted-foreground">
                <span>Authenticity</span>
                <span className="text-right font-medium text-foreground">
                  {trust.authenticityScore > 0 ? `${trust.authenticityScore}%` : "—"}
                </span>
                <span>OCR confidence</span>
                <span className="text-right font-medium text-foreground">
                  {trust.ocrConfidence > 0 ? `${trust.ocrConfidence}%` : "—"}
                </span>
                <span>Retailer score</span>
                <span className="text-right font-medium text-foreground">
                  {trust.retailerTrustScore > 0 ? `${trust.retailerTrustScore}/100` : "—"}
                </span>
              </div>
            </div>

            <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>

            <Separator />

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                className="flex-1 bg-revival-orange text-accent-foreground hover:bg-revival-orange/90"
                onClick={() => {
                  addItem(product.id, 1)
                  toast.success("Added to cart")
                }}
              >
                <ShoppingCart className="mr-2 h-4 w-4" />
                Add to cart
              </Button>
              <Button variant="outline" className="flex-1" asChild>
                <Link href={`/products/${product.id}`} onClick={() => onOpenChange(false)}>
                  <Zap className="mr-2 h-4 w-4" />
                  Full detail
                </Link>
              </Button>
            </div>

            {retailer && (
              <p className="text-[11px] text-muted-foreground">
                Sold by <strong className="text-foreground">{retailer.shopName}</strong> ·{" "}
                {product.city}
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
