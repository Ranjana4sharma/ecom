"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { DashboardShell } from "@/components/revival/dashboard-shell"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { RefreshCw, ShoppingBag } from "lucide-react"
import { retailerNavItems } from "@/lib/retailer-nav"
import { toast } from "sonner"

type OrderRow = {
  id: string
  status: string
  statusLabel: string
  totalLabel: string
  createdAt: string
  itemCount: number
  items: { productId: string; title: string; quantity: number; unitPrice: number }[]
}

function orderBadge(status: string) {
  const s = status.toUpperCase()
  if (s === "DELIVERED") return <Badge className="bg-green-600 hover:bg-green-600">Delivered</Badge>
  if (s === "CANCELLED") return <Badge variant="destructive">Cancelled</Badge>
  if (s === "SHIPPED") return <Badge className="bg-blue-600 hover:bg-blue-600">Shipped</Badge>
  return <Badge variant="secondary">{s}</Badge>
}

export default function RetailerOrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    fetch("/api/retailer/orders", { credentials: "include", cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) {
          toast.error(typeof d.error === "string" ? d.error : "Could not load orders.")
          setOrders([])
          return
        }
        setOrders(Array.isArray(d.orders) ? d.orders : [])
      })
      .catch(() => {
        toast.error("Network error.")
        setOrders([])
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <DashboardShell title="Orders" role="retailer" navItems={retailerNavItems}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Orders</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Customer orders that include your SKUs. Fulfillment status updates when your order API is
            connected.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Card className="min-w-0 max-w-full overflow-hidden">
        <CardContent className="min-w-0 max-w-full p-0">
          {loading ? (
            <div className="py-20 text-center text-sm text-muted-foreground">Loading orders…</div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <ShoppingBag className="h-12 w-12 text-muted-foreground/40" />
              <p className="font-medium text-foreground">No orders yet</p>
              <p className="max-w-md text-sm text-muted-foreground">
                When buyers check out with your products, they will show up here. List more SKUs from{" "}
                <Link href="/retailer/add-product" className="text-revival-orange hover:underline">
                  Add product
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="w-full max-w-full">
              <Table className="w-full table-fixed text-sm">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[18%] whitespace-normal">Order</TableHead>
                    <TableHead className="hidden min-w-0 whitespace-normal md:table-cell md:w-[38%]">
                      Items
                    </TableHead>
                    <TableHead className="w-12 text-right">Units</TableHead>
                    <TableHead className="w-[18%] text-right whitespace-normal">Total</TableHead>
                    <TableHead className="w-[20%] whitespace-normal">Status</TableHead>
                    <TableHead className="hidden w-[22%] whitespace-normal sm:table-cell">
                      Placed
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {o.id.slice(0, 8)}…
                      </TableCell>
                      <TableCell className="hidden min-w-0 md:table-cell">
                        <ul className="wrap-break-word text-xs text-muted-foreground">
                          {o.items.slice(0, 2).map((i) => (
                            <li key={i.productId} className="truncate">
                              {i.title} × {i.quantity}
                            </li>
                          ))}
                          {o.items.length > 2 && (
                            <li>+{o.items.length - 2} more</li>
                          )}
                        </ul>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{o.itemCount}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {o.totalLabel}
                      </TableCell>
                      <TableCell>{orderBadge(o.status)}</TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                        {o.createdAt ? new Date(o.createdAt).toLocaleString() : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  )
}
