"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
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
import { RefreshCw, FileCheck } from "lucide-react"
import { retailerNavItems } from "@/lib/retailer-nav"
import { formatPrice, type Product } from "@/lib/data"
import { toast } from "sonner"

type Row = Product & { verifyStatus: string }

function statusBadge(status: string) {
  const s = status.toUpperCase()
  if (s === "APPROVED")
    return <Badge className="bg-green-600 hover:bg-green-600">Approved</Badge>
  if (s === "REJECTED")
    return <Badge variant="destructive">Rejected</Badge>
  return <Badge variant="secondary">Pending</Badge>
}

export default function RetailerVerificationsPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    fetch("/api/retailer/products", { credentials: "include", cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) {
          toast.error(typeof d.error === "string" ? d.error : "Could not load.")
          setRows([])
          return
        }
        const all = (Array.isArray(d.products) ? d.products : []) as Row[]
        setRows(all.filter((p) => p.verifyStatus?.toUpperCase() !== "APPROVED"))
      })
      .catch(() => {
        toast.error("Network error.")
        setRows([])
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <DashboardShell title="Verifications" role="retailer" navItems={retailerNavItems}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Verifications</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Listings waiting on review or rejected — approved products appear in{" "}
            <Link href="/retailer/products" className="text-revival-orange hover:underline">
              My Products
            </Link>{" "}
            and on the shop when live.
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
            <div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <FileCheck className="h-12 w-12 text-muted-foreground/40" />
              <p className="font-medium text-foreground">Nothing in the queue</p>
              <p className="max-w-md text-sm text-muted-foreground">
                All your listings are approved, or you have not added SKUs yet.{" "}
                <Link href="/retailer/add-product" className="text-revival-orange hover:underline">
                  Add a product
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14"> </TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead className="hidden sm:table-cell">Category</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right"> </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="relative h-11 w-11 overflow-hidden rounded-md border bg-muted">
                          <Image
                            src={p.image || "/images/revival-logo.png"}
                            alt=""
                            fill
                            className="object-cover"
                            sizes="44px"
                          />
                        </div>
                      </TableCell>
                      <TableCell className="min-w-0 align-middle">
                        <p className="wrap-break-word font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.city}</p>
                      </TableCell>
                      <TableCell className="hidden min-w-0 wrap-break-word text-muted-foreground sm:table-cell">
                        {p.category}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatPrice(p.sellingPrice)}
                      </TableCell>
                      <TableCell>{statusBadge(p.verifyStatus)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href="/retailer/add-product">Update listing</Link>
                        </Button>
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
