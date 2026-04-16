"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { Header } from "@/components/revival/header"
import { Footer } from "@/components/revival/footer"
import { formatPrice, type Product } from "@/lib/data"
import { useCatalogProducts } from "@/hooks/use-catalog-products"
import { useRetailersCatalog } from "@/hooks/use-retailers-catalog"
import { useRecentlyViewed } from "@/hooks/use-recently-viewed"
import { getTrustForProduct } from "@/services/trust-display-service"
import { similarProducts } from "@/utils/similar-products"
import { RecentlyViewedSection } from "@/features/products/recently-viewed-section"
import { ProductQuickView } from "@/features/products/product-quick-view"
import { ProductCard } from "@/components/revival/product-card"
import { ProductImage } from "@/components/revival/product-image"
import {
  Star,
  Heart,
  ShoppingCart,
  Zap,
  ShieldCheck,
  Truck,
  RotateCcw,
  MapPin,
  Minus,
  Plus,
  Share2,
  ChevronRight,
  Flame,
  BadgeCheck,
  Activity,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { useCart } from "@/store/cart-context"
import { Progress } from "@/components/ui/progress"
import { useWishlistIds } from "@/hooks/use-wishlist-ids"
import { cn } from "@/lib/utils"

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const products = useCatalogProducts()
  const retailers = useRetailersCatalog()
  const product = products.find((p) => p.id === id)
  const [quantity, setQuantity] = useState(1)
  const { remember, ids: recentIds } = useRecentlyViewed()
  const { addItem } = useCart()
  const { has, toggle } = useWishlistIds()
  const [qv, setQv] = useState<Product | null>(null)

  useEffect(() => {
    if (product) remember(product.id)
  }, [product, remember])

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Header />
        <main className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground">Product Not Found</h1>
            <p className="mt-2 text-muted-foreground">The product you are looking for does not exist.</p>
            <Button className="mt-4 bg-revival-deep-blue text-primary-foreground" asChild>
              <Link href="/products">Browse Products</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const trust = getTrustForProduct(product, retailers)
  const retailer = retailers.find((r) => r.id === product.retailerId)
  const relatedProducts = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4)
  const similar = similarProducts(product, products, 6).filter(
    (p) => !relatedProducts.some((r) => r.id === p.id)
  )

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="mx-auto max-w-7xl px-4 py-3">
          <nav className="flex items-center gap-1 text-sm text-muted-foreground">
            <Link href="/" className="hover:text-revival-deep-blue">
              Home
            </Link>
            <ChevronRight className="h-3 w-3" />
            <Link href="/products" className="hover:text-revival-deep-blue">
              Products
            </Link>
            <ChevronRight className="h-3 w-3" />
            <Link
              href={`/products?category=${product.category}`}
              className="hover:text-revival-deep-blue"
            >
              {product.category}
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-foreground">{product.name}</span>
          </nav>
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-12">
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Product Image */}
            <div className="space-y-4">
              <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-secondary">
                <ProductImage
                  product={product}
                  priority
                  sizes="(max-width:1024px) 100vw, 50vw"
                  className="bg-muted"
                />

                <div className="absolute left-4 top-4 flex flex-col gap-2">
                  {product.badge && (
                    <Badge className="bg-revival-orange text-accent-foreground gap-1 text-sm">
                      <Flame className="h-3.5 w-3.5" />
                      {product.badge}
                    </Badge>
                  )}
                  {product.verified && (
                    <Badge className="border border-revival-badge-green/40 bg-card/95 text-revival-badge-green backdrop-blur-sm">
                      <BadgeCheck className="mr-1 h-3.5 w-3.5" />
                      Verified listing
                    </Badge>
                  )}
                </div>
                <div className="absolute right-4 top-4">
                  <Badge className="bg-revival-deep-blue text-primary-foreground text-lg">
                    {product.discount}% OFF
                  </Badge>
                </div>
              </div>
            </div>

            {/* Product Info */}
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="text-sm text-revival-orange font-medium">{product.category}</p>
                  <h1 className="mt-1 text-2xl font-bold leading-tight text-foreground md:text-3xl">
                    {product.name}
                  </h1>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      const add = !has(product.id)
                      toggle(product.id)
                      toast.message(add ? "Saved to wishlist" : "Removed from wishlist")
                    }}
                  >
                    <Heart
                      className={cn("h-4 w-4", has(product.id) && "fill-revival-orange text-revival-orange")}
                    />
                    <span className="sr-only">Wishlist</span>
                  </Button>
                  <Button variant="outline" size="icon">
                    <Share2 className="h-4 w-4" />
                    <span className="sr-only">Share</span>
                  </Button>
                </div>
              </div>

              {/* Rating */}
              <div className="mt-3 flex items-center gap-3">
                <div className="flex items-center gap-1 rounded-md bg-revival-badge-green px-2 py-1 text-sm font-semibold text-primary-foreground">
                  {product.rating}
                  <Star className="h-3.5 w-3.5 fill-current" />
                </div>
                <span className="text-sm text-muted-foreground">
                  {product.reviews.toLocaleString()} ratings & reviews
                </span>
              </div>

              <Separator className="my-4" />

              {/* Price */}
              <div>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold text-foreground">
                    {formatPrice(product.sellingPrice)}
                  </span>
                  <span className="text-lg text-muted-foreground line-through">
                    {formatPrice(product.mrp)}
                  </span>
                  <Badge className="bg-revival-badge-green text-primary-foreground">
                    Save {formatPrice(product.mrp - product.sellingPrice)}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">Inclusive of all taxes</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Listing source: </span>
                  {product.sourceLabel ?? "Revival marketplace"}
                </p>
              </div>

              <Separator className="my-4" />

              {/* Seller Info */}
              <div className="rounded-lg border border-border bg-secondary/50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Sold by</p>
                    <p className="font-medium text-foreground">{product.retailer}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">{product.city}</span>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-revival-badge-green">
                    <ShieldCheck className="h-4 w-4" />
                    Trust score {retailer ? `${trust.retailerTrustScore}/100` : "—"}
                  </span>
                  {retailer && trust.retailerRatingStars > 0 && (
                    <span className="text-xs text-muted-foreground">
                      ★ {trust.retailerRatingStars} retailer rating
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-revival-deep-blue/15 bg-revival-deep-blue/5 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Activity className="h-4 w-4 text-revival-deep-blue" />
                  Verification details
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Authenticity score</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Progress value={trust.authenticityScore || 0} className="h-1.5 flex-1" />
                      <span className="text-xs font-medium">
                        {trust.authenticityScore > 0 ? `${trust.authenticityScore}%` : "—"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Bill OCR confidence</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Progress value={trust.ocrConfidence || 0} className="h-1.5 flex-1" />
                      <span className="text-xs font-medium">
                        {trust.ocrConfidence > 0 ? `${trust.ocrConfidence}%` : "—"}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{trust.managerLabel}</p>
                {trust.billReference && (
                  <p className="mt-1 text-[11px] font-mono text-muted-foreground">
                    Bill ref {trust.billReference}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="ghost" className="text-revival-orange" asChild>
                    <Link href="/retailer/add-product">See retailer verification flow</Link>
                  </Button>
                </div>
              </div>

              {/* Quantity */}
              <div className="mt-4 flex items-center gap-4">
                <span className="text-sm font-medium text-foreground">Quantity:</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  >
                    <Minus className="h-3 w-3" />
                    <span className="sr-only">Decrease quantity</span>
                  </Button>
                  <span className="w-8 text-center font-medium">{quantity}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  >
                    <Plus className="h-3 w-3" />
                    <span className="sr-only">Increase quantity</span>
                  </Button>
                </div>
                <span className="text-sm text-muted-foreground">
                  {product.stock} items available
                </span>
              </div>

              {/* CTA */}
              <div className="mt-6 flex gap-3">
                <Button
                  size="lg"
                  className="flex-1 bg-revival-orange text-accent-foreground hover:bg-revival-orange/90"
                  onClick={() => {
                    addItem(product.id, quantity)
                    toast.success("Added to cart!")
                  }}
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Add to Cart
                </Button>
                <Button
                  size="lg"
                  className="flex-1 bg-revival-deep-blue text-primary-foreground hover:bg-revival-deep-blue/90"
                  onClick={() => toast.success("Proceeding to checkout!")}
                >
                  <Zap className="mr-2 h-4 w-4" />
                  Buy Now
                </Button>
              </div>

              {/* Benefits */}
              <div className="mt-6 grid grid-cols-3 gap-3">
                {[
                  { icon: Truck, label: "Delivery", sub: "Policies set by your ops team" },
                  { icon: RotateCcw, label: "Returns", sub: "Configure return window" },
                  { icon: ShieldCheck, label: "Listing", sub: "Details from the seller" },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center rounded-lg border border-border p-3 text-center"
                  >
                    <item.icon className="mb-1 h-5 w-5 text-revival-deep-blue" />
                    <span className="text-xs font-medium text-foreground">{item.label}</span>
                    <span className="text-[10px] text-muted-foreground">{item.sub}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="description" className="mt-10">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="description">Description</TabsTrigger>
              <TabsTrigger value="reviews">Reviews ({product.reviews})</TabsTrigger>
              <TabsTrigger value="seller">Seller Info</TabsTrigger>
            </TabsList>
            <TabsContent value="description" className="mt-4">
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="mb-3 text-lg font-semibold text-foreground">Product Description</h3>
                <p className="leading-relaxed text-muted-foreground">{product.description}</p>
                <div className="mt-4 space-y-2">
                  <p className="text-sm text-foreground">
                    <strong>Category:</strong> {product.category}
                  </p>
                  <p className="text-sm text-foreground">
                    <strong>MRP:</strong> {formatPrice(product.mrp)}
                  </p>
                  <p className="text-sm text-foreground">
                    <strong>Stock Status:</strong> {product.stock} units available
                  </p>
                  <p className="text-sm text-foreground">
                    <strong>Listed Since:</strong> {product.createdAt}
                  </p>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="reviews" className="mt-4">
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="mb-3 text-lg font-semibold text-foreground">Customer Reviews</h3>
                <p className="text-sm text-muted-foreground">
                  No reviews yet. Connect a reviews API or show ratings when shoppers leave feedback.
                </p>
              </div>
            </TabsContent>
            <TabsContent value="seller" className="mt-4">
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="mb-3 text-lg font-semibold text-foreground">Seller Information</h3>
                <div className="space-y-2 text-sm">
                  <p><strong>Shop:</strong> {product.retailer}</p>
                  <p><strong>Location:</strong> {product.city}</p>
                  {retailer && (
                    <>
                      <p>
                        <strong>Trust score:</strong> {retailer.trustScore}/100
                      </p>
                      <p>
                        <strong>Shipped orders:</strong> {retailer.totalSales.toLocaleString()}
                      </p>
                    </>
                  )}
                  <p className="flex items-center gap-1">
                    <ShieldCheck className="h-4 w-4 text-revival-badge-green" />
                    <strong className="text-revival-badge-green">Verified Seller</strong>
                  </p>
                  <p className="text-muted-foreground">
                    Information comes from your retailer catalog. Add your own verification and quality workflow when
                    integrated.
                  </p>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-6 text-xl font-bold text-foreground">
                More from {product.category}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {relatedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} onQuickView={setQv} />
                ))}
              </div>
            </section>
          )}

          {similar.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-6 text-xl font-bold text-foreground">Similar picks for you</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {similar.slice(0, 4).map((p) => (
                  <ProductCard key={p.id} product={p} onQuickView={setQv} />
                ))}
              </div>
            </section>
          )}

          <RecentlyViewedSection
            ids={recentIds.filter((rid) => rid !== product.id)}
            onQuickView={setQv}
          />
          <ProductQuickView product={qv} open={!!qv} onOpenChange={(o) => !o && setQv(null)} />
        </div>
      </main>
      <Footer />
    </div>
  )
}
