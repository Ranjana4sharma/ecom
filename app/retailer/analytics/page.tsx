"use client"

import { useEffect, useState } from "react"
import { DashboardShell } from "@/components/revival/dashboard-shell"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { retailerNavItems } from "@/lib/retailer-nav"
import { RetailerGrowthPanel } from "@/features/retailer/retailer-growth-panel"
import { dashboardFetch } from "@/api/dashboard-fetch"
import { BarChart3, IndianRupee, Package, ShoppingBag } from "lucide-react"
import { toast } from "sonner"
import { formatPrice } from "@/lib/data"

type Summary = {
  revenue?: number
  orders?: number
  activeListings?: number
}

export default function RetailerAnalyticsPage() {
  const [retailerId, setRetailerId] = useState<string | undefined>(undefined)
  const [summary, setSummary] = useState<Summary | null>(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const res = await fetch("/api/retailer/session", { credentials: "include", cache: "no-store" })
      const d = await res.json().catch(() => ({}))
      if (!alive) return
      if (!res.ok || !d.retailerProfileId) {
        toast.error("Could not load retailer session.")
        return
      }
      setRetailerId(String(d.retailerProfileId))

      const ar = await dashboardFetch(
        `/api/analytics/summary?retailerId=${encodeURIComponent(d.retailerProfileId)}`,
        "retailer"
      )
      const aj = await ar.json().catch(() => ({}))
      if (ar.ok && aj.retailer) {
        setSummary({
          revenue: aj.retailer.revenue,
          orders: aj.retailer.orders,
          activeListings: aj.retailer.activeListings,
        })
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  return (
    <DashboardShell title="Analytics" role="retailer" navItems={retailerNavItems}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground">Analytics</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          High-level performance from your analytics service (demo data until Mongo-backed metrics
          land).
        </p>
      </div>

      {summary && (
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <IndianRupee className="h-3.5 w-3.5" /> Revenue (demo slice)
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {formatPrice(summary.revenue ?? 0)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <ShoppingBag className="h-3.5 w-3.5" /> Orders
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">{summary.orders ?? 0}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5" /> Active listings
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">{summary.activeListings ?? 0}</CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}

      <div className="mb-4 flex items-center gap-2 text-revival-deep-blue">
        <BarChart3 className="h-5 w-5" />
        <span className="font-semibold">Growth &amp; pricing</span>
      </div>
      <RetailerGrowthPanel retailerId={retailerId} />
    </DashboardShell>
  )
}
