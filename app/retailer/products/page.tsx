"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Plus, RefreshCw, ExternalLink, ClipboardList, Trash2 } from "lucide-react"
import { retailerNavItems } from "@/lib/retailer-nav"
import { DashboardShell } from "@/components/revival/dashboard-shell"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatPrice, type Product } from "@/lib/data"
import { toast } from "sonner"

type Row = Product & { verifyStatus: string }

function statusBadge(status: string) {
  const s = status.toUpperCase()
  if (s === "APPROVED")
    return <Badge className="bg-green-600 hover:bg-green-600">Live</Badge>
  if (s === "REJECTED")
    return <Badge variant="destructive">Rejected</Badge>
  return <Badge variant="secondary">Pending review</Badge>
}

export default function RetailerProductsPage() {
  const [items, setItems] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = () => {
    setLoading(true)
    fetch("/api/retailer/products", { credentials: "include", cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) {
          toast.error(typeof d.error === "string" ? d.error : "Could not load your products.")
          setItems([])
          return
        }
        setItems(Array.isArray(d.products) ? d.products : [])
      })
      .catch(() => {
        toast.error("Network error loading products.")
        setItems([])
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/retailer/products/${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
        credentials: "include",
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(typeof d.error === "string" ? d.error : "Could not delete product.")
        return
      }
      toast.success("Product removed from your catalog.")
      setDeleteTarget(null)
      load()
    } catch {
      toast.error("Network error.")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <DashboardShell title="My Products" role="retailer" navItems={retailerNavItems}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">My Products</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            SKUs tied to your retailer account (all verification states). Approved items appear on
            the storefront.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" className="bg-revival-orange text-accent-foreground" asChild>
            <Link href="/retailer/add-product">
              <Plus className="mr-2 h-4 w-4" />
              Add product
            </Link>
          </Button>
        </div>
      </div>

      <Card className="min-w-0 max-w-full overflow-hidden">
        <CardContent className="min-w-0 max-w-full p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
              Loading your catalog…
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-16 px-4 text-center">
              <ClipboardList className="h-12 w-12 text-muted-foreground/50" />
              <div>
                <p className="font-medium text-foreground">No products yet</p>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  After <code className="rounded bg-muted px-1 text-xs">npm run db:seed</code>, a demo
                  SKU appears here. Add more from{" "}
                  <Link href="/retailer/add-product" className="text-revival-orange hover:underline">
                    Add product
                  </Link>
                  .
                </p>
              </div>
              <Button asChild className="bg-revival-orange text-accent-foreground">
                <Link href="/retailer/add-product">Add your first product</Link>
              </Button>
            </div>
          ) : (
            <div className="w-full max-w-full">
              <Table className="w-full table-fixed text-sm">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14 shrink-0"> </TableHead>
                    <TableHead className="min-w-0 whitespace-normal">Product</TableHead>
                    <TableHead className="hidden w-[18%] min-w-0 whitespace-normal md:table-cell">
                      Category
                    </TableHead>
                    <TableHead className="w-[14%] text-right whitespace-normal">MRP</TableHead>
                    <TableHead className="w-[14%] text-right whitespace-normal">Price</TableHead>
                    <TableHead className="w-12 text-right">Qty</TableHead>
                    <TableHead className="w-[22%] whitespace-normal">Status</TableHead>
                    <TableHead className="w-24 text-right"> </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="align-middle">
                        <div className="relative mx-auto h-10 w-10 shrink-0 overflow-hidden rounded-md border bg-muted sm:h-12 sm:w-12">
                          <Image
                            src={p.image || "/images/revival-logo.png"}
                            alt=""
                            fill
                            className="object-cover"
                            sizes="48px"
                          />
                        </div>
                      </TableCell>
                      <TableCell className="min-w-0 align-middle">
                        <p className="wrap-break-word font-medium text-foreground">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.city}</p>
                      </TableCell>
                      <TableCell className="hidden min-w-0 wrap-break-word text-muted-foreground md:table-cell">
                        {p.category}
                      </TableCell>
                      <TableCell className="align-middle text-right text-xs tabular-nums sm:text-sm">
                        {formatPrice(p.mrp)}
                      </TableCell>
                      <TableCell className="align-middle text-right text-xs font-medium tabular-nums sm:text-sm">
                        {formatPrice(p.sellingPrice)}
                      </TableCell>
                      <TableCell className="align-middle text-right tabular-nums">{p.stock}</TableCell>
                      <TableCell className="align-middle">{statusBadge(p.verifyStatus)}</TableCell>
                      <TableCell className="align-middle text-right">
                        <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end sm:gap-1">
                          {p.verifyStatus?.toUpperCase() === "APPROVED" ? (
                            <Button variant="ghost" size="sm" className="h-8 px-2" asChild>
                              <Link href={`/products/${p.id}`} className="gap-1">
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">View</span>
                              </Link>
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && !deleting && setDeleteTarget(null)}>
        <AlertDialogContent className="max-w-[95vw] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this product?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `“${deleteTarget.name}” will be removed from your catalog. You can’t delete if it appears on an existing order.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault()
                void confirmDelete()
              }}
            >
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardShell>
  )
}
