"use client"

import Link from "next/link"
import { Header } from "@/components/revival/header"
import { Footer } from "@/components/revival/footer"
import { LoginGate } from "@/components/revival/login-gate"
import { useCustomerSession } from "@/hooks/use-customer-session"
import { orders as seedOrders, formatPrice, type Order } from "@/lib/data"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Package } from "lucide-react"
import { useEffect, useState } from "react"
import { CUSTOMER_ORDERS_EVENT, loadCustomerOrders } from "@/lib/customer-orders-storage"

function mergeOrders(customer: Order[]): Order[] {
  const byId = new Map<string, Order>()
  for (const o of seedOrders) byId.set(o.id, o)
  for (const o of customer) byId.set(o.id, o)
  return [...byId.values()].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

export default function MyOrdersPage() {
  const { isLoggedIn } = useCustomerSession()
  const [list, setList] = useState<Order[]>([])

  useEffect(() => {
    if (!isLoggedIn) {
      setList([])
      return
    }
    const refresh = () => setList(mergeOrders(loadCustomerOrders()))
    refresh()
    window.addEventListener(CUSTOMER_ORDERS_EVENT, refresh)
    return () => window.removeEventListener(CUSTOMER_ORDERS_EVENT, refresh)
  }, [isLoggedIn])

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-8">
          <h1 className="text-2xl font-bold text-foreground">My orders</h1>
          <p className="mt-1 text-sm text-muted-foreground">Track and manage your purchases</p>

          {!isLoggedIn ? (
            <LoginGate
              title="Sign in to see your orders"
              description="Order history is available after you log in. Your data stays in this browser until you connect a real account API."
              nextPath="/orders"
            />
          ) : list.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
              <Package className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-4 font-medium text-foreground">No orders yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                When you place orders, they will appear here. Checkout is not wired yet — orders can be saved from
                cart later.
              </p>
              <Button className="mt-6 bg-revival-orange text-accent-foreground" asChild>
                <Link href="/products">Browse products</Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-8 space-y-3">
              {list.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/orders/${o.id}`}
                    className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 transition-colors hover:border-revival-orange/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium text-foreground">{o.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {o.id} · {new Date(o.createdAt).toLocaleDateString("en-IN")} · Qty {o.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-foreground">{formatPrice(o.totalAmount)}</span>
                      <Badge variant="outline" className="capitalize">
                        {o.status}
                      </Badge>
                    </div>
                  </Link>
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
