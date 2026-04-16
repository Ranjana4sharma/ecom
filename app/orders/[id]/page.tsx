"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { Header } from "@/components/revival/header"
import { Footer } from "@/components/revival/footer"
import { LoginGate } from "@/components/revival/login-gate"
import { useCustomerSession } from "@/hooks/use-customer-session"
import { OrderTimelinePanel } from "@/features/orders/order-logistics-panel"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatPrice } from "@/lib/data"
import type { Order } from "@/lib/data"
import type { Product } from "@/lib/data"
import type { OrderTimelineStep } from "@/services/order-logistics-service"

type Bundle = {
  order: Order
  product?: Product
  timeline: OrderTimelineStep[]
  pickup: { partner: string; pickupWindow: string; trackingId: string }
  returnWindowDays: number
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { isLoggedIn } = useCustomerSession()
  const [data, setData] = useState<Bundle | null>(undefined)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoggedIn) {
      setData(null)
      setErr(null)
      return
    }
    setData(undefined)
    setErr(null)
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(id)}/timeline`, {
          credentials: "include",
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) {
          setErr(json.error || "Failed to load")
          setData(null)
          return
        }
        if (!cancelled) {
          const { role: _role, ...rest } = json as Bundle & { role?: string }
          setData(rest)
        }
      } catch {
        if (!cancelled) {
          setErr("Network error")
          setData(null)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id, isLoggedIn])

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 py-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Order #{id}</h1>
              <p className="text-sm text-muted-foreground">Track, pickups, and returns</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/products">Continue shopping</Link>
            </Button>
          </div>

          {!isLoggedIn ? (
            <LoginGate
              title="Sign in to track this order"
              description="Order details and timeline are shown only after you log in."
              nextPath={`/orders/${id}`}
            />
          ) : null}

          {isLoggedIn && data === undefined && (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-64 w-full rounded-xl" />
            </div>
          )}

          {isLoggedIn && err && (
            <p className="text-sm text-destructive">
              {err}.{" "}
              <Link href="/cart" className="underline">
                Back to cart
              </Link>
            </p>
          )}

          {isLoggedIn && data && (
            <div className="grid gap-6 lg:grid-cols-5">
              <div className="rounded-xl border bg-card p-4 lg:col-span-2">
                <p className="text-xs text-muted-foreground">Status</p>
                <p className="text-lg font-semibold capitalize text-foreground">{data.order.status}</p>
                <p className="mt-3 text-sm text-muted-foreground">{data.order.productName}</p>
                <p className="mt-2 text-2xl font-bold">{formatPrice(data.order.totalAmount)}</p>
                <p className="text-xs text-muted-foreground">
                  {data.order.customerName} · {data.order.customerCity}
                </p>
              </div>
              <div className="lg:col-span-3">
                <OrderTimelinePanel
                  timeline={data.timeline}
                  pickup={data.pickup}
                  returnWindowDays={data.returnWindowDays}
                  orderId={data.order.id}
                />
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
