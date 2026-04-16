"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Header } from "@/components/revival/header"
import { Footer } from "@/components/revival/footer"
import { formatPrice, type Product } from "@/lib/data"
import { useCatalogProducts } from "@/hooks/use-catalog-products"
import { useCustomerSession } from "@/hooks/use-customer-session"
import { ProductImage } from "@/components/revival/product-image"
import { useCart } from "@/store/cart-context"
import {
  ShieldCheck,
  Minus,
  Plus,
  Trash2,
  Tag,
  Truck,
  ArrowRight,
  ShoppingBag,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false)
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve(true)
  return new Promise((resolve) => {
    const s = document.createElement("script")
    s.src = "https://checkout.razorpay.com/v1/checkout.js"
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })
}

export default function CartPage() {
  const router = useRouter()
  const { isLoggedIn } = useCustomerSession()
  const products = useCatalogProducts()
  const { lines, updateQty, removeItem, clear } = useCart()
  const [couponCode, setCouponCode] = useState("")
  const [address, setAddress] = useState("")
  const [payMethod, setPayMethod] = useState<"cod" | "razorpay">("cod")
  const [checkoutBusy, setCheckoutBusy] = useState(false)

  const cartProducts = useMemo(
    () =>
      lines
        .map((item) => {
          const product = products.find((p) => p.id === item.productId)
          return product ? { ...product, quantity: item.quantity } : null
        })
        .filter(Boolean) as (Product & { quantity: number })[],
    [lines, products]
  )

  const subtotal = cartProducts.reduce(
    (sum, p) => sum + p.sellingPrice * p.quantity,
    0
  )
  const totalMrp = cartProducts.reduce(
    (sum, p) => sum + p.mrp * p.quantity,
    0
  )
  const discount = totalMrp - subtotal
  const deliveryFee = subtotal > 499 ? 0 : 49
  const total = subtotal + deliveryFee

  const bumpQuantity = (productId: string, delta: number) => {
    const line = lines.find((l) => l.productId === productId)
    if (!line) return
    const next = line.quantity + delta
    if (next <= 0) {
      removeItem(productId)
      toast.success("Item removed from cart")
      return
    }
    const cap = products.find((p) => p.id === productId)?.stock ?? next
    updateQty(productId, Math.min(next, cap))
  }

  const onRemove = (productId: string) => {
    removeItem(productId)
    toast.success("Item removed from cart")
  }

  const runCheckout = async () => {
    if (!isLoggedIn) {
      toast.error("Please log in to checkout.")
      router.push(`/auth/login?next=${encodeURIComponent("/cart")}`)
      return
    }
    if (cartProducts.length === 0) {
      toast.error("Your cart has no valid products.")
      return
    }
    const addr = address.trim() || "Address collected at delivery (update profile later)"
    if (addr.length < 5) {
      toast.error("Enter a delivery address (at least a few characters).")
      return
    }

    setCheckoutBusy(true)
    try {
      const res = await fetch("/api/orders/create", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
          paymentMethod: payMethod,
          shippingAddress: addr,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(typeof data.error === "string" ? data.error : "Checkout failed.")
        return
      }

      if (payMethod === "cod") {
        toast.success("Order placed — pay on delivery.")
        clear()
        router.push(`/orders/${data.orderId}`)
        return
      }

      const okScript = await loadRazorpayScript()
      if (!okScript || !(window as unknown as { Razorpay?: new (o: object) => { open: () => void } }).Razorpay) {
        toast.error("Could not load Razorpay checkout. Check NEXT_PUBLIC_RAZORPAY_KEY_ID / keys.")
        return
      }

      const Rz = (window as unknown as { Razorpay: new (o: object) => { open: () => void } }).Razorpay
      const orderId = data.orderId as string
      const rzOrderId = data.razorpayOrderId as string
      const amount = data.amount as number
      const keyId = data.keyId as string

      const options = {
        key: keyId,
        amount,
        currency: data.currency || "INR",
        order_id: rzOrderId,
        name: "Revival",
        description: "Order payment",
        handler: async (response: {
          razorpay_payment_id: string
          razorpay_order_id: string
          razorpay_signature: string
        }) => {
          try {
            const v = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                revivalOrderId: orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            })
            const vr = await v.json().catch(() => ({}))
            if (!v.ok) {
              toast.error(typeof vr.error === "string" ? vr.error : "Payment verification failed.")
              return
            }
            toast.success("Payment successful!")
            clear()
            router.push(`/orders/${orderId}`)
          } catch {
            toast.error("Could not verify payment.")
          }
        },
        theme: { color: "#ea580c" },
      }

      const rz = new Rz(options)
      rz.open()
    } finally {
      setCheckoutBusy(false)
    }
  }

  if (lines.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Header />
        <main className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <ShoppingBag className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
            <h1 className="text-2xl font-bold text-foreground">Your Cart is Empty</h1>
            <p className="mt-2 text-muted-foreground">
              Explore our amazing dead stock deals and start saving!
            </p>
            <Button className="mt-6 bg-revival-orange text-accent-foreground" asChild>
              <Link href="/products">
                Browse Products
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <h1 className="mb-6 text-2xl font-bold text-foreground">
            Shopping Cart ({lines.length} items)
          </h1>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              <div className="space-y-4">
                {cartProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex gap-4 rounded-xl border border-border bg-card p-4"
                  >
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-secondary">
                      <ProductImage product={product} sizes="96px" />
                    </div>

                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/products/${product.id}`}
                            className="font-medium text-foreground hover:text-revival-deep-blue"
                          >
                            {product.name}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Seller: {product.retailer} | {product.city}
                          </p>
                          {product.badge && (
                            <Badge
                              variant="outline"
                              className="mt-1 border-revival-badge-green text-revival-badge-green text-[10px]"
                            >
                              <ShieldCheck className="mr-0.5 h-3 w-3" />
                              Verified
                            </Badge>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => onRemove(product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Remove</span>
                        </Button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => bumpQuantity(product.id, -1)}
                          >
                            <Minus className="h-3 w-3" />
                            <span className="sr-only">Decrease</span>
                          </Button>
                          <span className="w-6 text-center text-sm font-medium">
                            {product.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => bumpQuantity(product.id, 1)}
                          >
                            <Plus className="h-3 w-3" />
                            <span className="sr-only">Increase</span>
                          </Button>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-foreground">
                            {formatPrice(product.sellingPrice * product.quantity)}
                          </p>
                          <p className="text-xs text-muted-foreground line-through">
                            {formatPrice(product.mrp * product.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Summary */}
            <div>
              <div className="sticky top-36 space-y-4">
                {/* Coupon */}
                <div className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Tag className="h-4 w-4" />
                    Apply Coupon
                  </div>
                  <div className="mt-2 flex gap-2">
                    <Input
                      placeholder="Enter coupon code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="h-9 text-sm"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toast.info("Coupon feature coming soon!")}
                    >
                      Apply
                    </Button>
                  </div>
                </div>

                {/* Summary */}
                <div className="rounded-xl border border-border bg-card p-4">
                  <h3 className="font-semibold text-foreground">Order Summary</h3>
                  <Separator className="my-3" />

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Price ({lines.reduce((s, l) => s + l.quantity, 0)} items)
                      </span>
                      <span className="text-foreground">{formatPrice(totalMrp)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Discount</span>
                      <span className="text-revival-badge-green">
                        - {formatPrice(discount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Delivery</span>
                      <span className={deliveryFee === 0 ? "text-revival-badge-green" : "text-foreground"}>
                        {deliveryFee === 0 ? "FREE" : formatPrice(deliveryFee)}
                      </span>
                    </div>
                  </div>

                  <Separator className="my-3" />

                  <div className="flex justify-between font-semibold">
                    <span className="text-foreground">Total</span>
                    <span className="text-lg text-foreground">{formatPrice(total)}</span>
                  </div>

                  <p className="mt-1 text-xs text-revival-badge-green font-medium">
                    You save {formatPrice(discount)} on this order!
                  </p>

                  <div className="mt-4 space-y-2">
                    <Label htmlFor="ship-addr" className="text-xs">
                      Delivery address
                    </Label>
                    <Textarea
                      id="ship-addr"
                      placeholder="Flat, street, city, PIN code…"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="min-h-[72px] text-sm"
                    />
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button
                      type="button"
                      variant={payMethod === "cod" ? "default" : "outline"}
                      size="sm"
                      className={
                        payMethod === "cod" ? "bg-revival-deep-blue text-primary-foreground" : ""
                      }
                      onClick={() => setPayMethod("cod")}
                    >
                      COD
                    </Button>
                    <Button
                      type="button"
                      variant={payMethod === "razorpay" ? "default" : "outline"}
                      size="sm"
                      className={
                        payMethod === "razorpay" ? "bg-revival-deep-blue text-primary-foreground" : ""
                      }
                      onClick={() => setPayMethod("razorpay")}
                    >
                      Pay online
                    </Button>
                  </div>

                  <Button
                    type="button"
                    className="mt-4 w-full bg-revival-orange text-accent-foreground hover:bg-revival-orange/90 disabled:opacity-60"
                    size="lg"
                    disabled={checkoutBusy}
                    onClick={() => void runCheckout()}
                  >
                    {checkoutBusy ? "Processing…" : "Proceed to Checkout"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  {!isLoggedIn && (
                    <p className="mt-2 text-center text-xs text-muted-foreground">
                      <Link href={`/auth/login?next=${encodeURIComponent("/cart")}`} className="text-revival-orange hover:underline">
                        Log in
                      </Link>{" "}
                      to complete purchase.
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-center gap-1 text-xs text-muted-foreground">
                    <Truck className="h-3 w-3" />
                    Delivery rules follow your store configuration
                  </div>
                </div>

                {/* Payment methods */}
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs font-medium text-foreground">Payment Options</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                    <Badge variant="outline">UPI</Badge>
                    <Badge variant="outline">Credit Card</Badge>
                    <Badge variant="outline">Debit Card</Badge>
                    <Badge variant="outline">Net Banking</Badge>
                    <Badge variant="outline">COD</Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
