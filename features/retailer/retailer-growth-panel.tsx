"use client"

import { useEffect, useMemo, useState } from "react"
import { Line, LineChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts"
import { TrendingUp, Rocket, Sparkles } from "lucide-react"
import { dashboardFetch } from "@/api/dashboard-fetch"
import { useCatalogProducts } from "@/hooks/use-catalog-products"
import { suggestSellingPrice } from "@/services/pricing-suggestion-service"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

export function RetailerGrowthPanel({ retailerId }: { retailerId?: string }) {
  const products = useCatalogProducts()
  const [viewsData, setViewsData] = useState<{ name: string; views: number }[]>([])
  const effectiveRetailerId = retailerId ?? products[0]?.retailerId ?? ""
  const sampleProduct = useMemo(
    () =>
      effectiveRetailerId
        ? products.find((p) => p.retailerId === effectiveRetailerId) ?? products[0]
        : products[0],
    [products, effectiveRetailerId]
  )
  const suggestion = useMemo(
    () =>
      sampleProduct
        ? suggestSellingPrice(sampleProduct, sampleProduct.purchasePrice)
        : null,
    [sampleProduct]
  )

  useEffect(() => {
    ;(async () => {
      const q = effectiveRetailerId ? `?retailerId=${encodeURIComponent(effectiveRetailerId)}` : ""
      const res = await dashboardFetch(`/api/analytics/summary${q}`, "retailer")
      if (!res.ok) {
        toast.error("Could not load product analytics.")
        setViewsData([])
        return
      }
      const json = (await res.json().catch(() => ({}))) as {
        retailer?: { viewsPerProduct?: { name?: string; views?: number }[] }
      }
      const rows = json.retailer?.viewsPerProduct ?? []
      setViewsData(
        rows.slice(0, 6).map((r) => {
          const name = typeof r?.name === "string" ? r.name : "Product"
          const views = typeof r?.views === "number" && !Number.isNaN(r.views) ? r.views : 0
          return {
            name: name.slice(0, 18) + (name.length > 18 ? "…" : ""),
            views,
          }
        })
      )
    })()
  }, [effectiveRetailerId])

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-4 w-4 text-revival-orange" />
            Product performance
          </CardTitle>
          <CardDescription>Views per SKU when your analytics API returns data</CardDescription>
        </CardHeader>
        <CardContent>
          {viewsData.length === 0 ? (
            <p className="flex h-56 items-center justify-center text-center text-sm text-muted-foreground">
              No view metrics yet. Add products and connect analytics.
            </p>
          ) : (
            <ChartContainer config={{ views: { label: "Views", color: "#e87c3e" } }} className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={viewsData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line type="monotone" dataKey="views" stroke="#e87c3e" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Rocket className="h-4 w-4 text-revival-deep-blue" />
            Boost &amp; pricing
          </CardTitle>
          <CardDescription>Growth levers for retailers</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="rounded-lg border bg-secondary/40 p-3">
            <p className="font-medium text-foreground">Boost product</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Premium slots rotate on the homepage carousel with CPA billing (UI only).
            </p>
            <Button
              size="sm"
              className="mt-2 w-full bg-revival-deep-blue text-primary-foreground"
              onClick={() =>
                toast.success("Boost checkout opens — connect Razorpay / internal ledger to go live.")
              }
            >
              Configure boost slot
            </Button>
          </div>
          <div className="rounded-lg border bg-secondary/40 p-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-revival-orange" />
              <p className="font-medium text-foreground">Pricing copilot</p>
              <Badge variant="outline" className="text-[10px]">
                Basic rules
              </Badge>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {suggestion?.rationale ?? "Add catalog products to see pricing hints."}
            </p>
            <p className="mt-2 text-sm">
              {suggestion && sampleProduct ? (
                <>
                  Suggested price{" "}
                  <span className="font-bold text-revival-orange">
                    ₹{suggestion.recommended.toLocaleString("en-IN")}
                  </span>{" "}
                  for <span className="line-clamp-2 font-medium">{sampleProduct.name}</span>
                </>
              ) : (
                <span className="text-muted-foreground">No catalog SKU yet.</span>
              )}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
