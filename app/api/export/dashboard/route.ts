import { NextResponse } from "next/server"
import { jsonInternalError } from "@/lib/api/http"
import { requireRoles } from "@/lib/api/role"
import { orders, products, retailers, verifications } from "@/lib/data"
import { toCsv } from "@/utils/csv"
import { rateLimit, clientKey } from "@/utils/rate-limit"
import { appendActivity } from "@/services/activity-log-service"

export const runtime = "nodejs"

export async function GET(req: Request) {
  try {
    const rl = rateLimit(clientKey(req, "export-dashboard"), 20, 60_000)
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many exports, slow down" }, { status: 429 })
    }

    const gate = await requireRoles(req, ["admin", "retailer", "manager"])
    if (gate instanceof NextResponse) return gate

    const { searchParams } = new URL(req.url)
    const kind = searchParams.get("kind") ?? "orders"

    try {
      appendActivity({
        actorRole: gate,
        action: "dashboard.export",
        target: kind,
        severity: "info",
      })
    } catch {
      /* non-fatal */
    }

    if (kind === "orders") {
      const csv = toCsv(
        ["id", "product", "amount", "status", "customer", "city", "date"],
        orders.map((o) => [
          o.id,
          o.productName,
          o.totalAmount,
          o.status,
          o.customerName,
          o.customerCity,
          o.createdAt,
        ])
      )
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="revival-orders.csv"',
        },
      })
    }

    if (kind === "retailers") {
      const csv = toCsv(
        ["id", "shop", "owner", "city", "trust", "products", "sales"],
        retailers.map((r) => [
          r.id,
          r.shopName,
          r.name,
          r.city,
          r.trustScore,
          r.totalProducts,
          r.totalSales,
        ])
      )
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="revival-retailers.csv"',
        },
      })
    }

    if (kind === "verifications") {
      const csv = toCsv(
        ["id", "product", "retailer", "status", "fraudScore", "submittedAt"],
        verifications.map((v) => [
          v.id,
          v.productName,
          v.retailerName,
          v.status,
          v.fraudScore,
          v.submittedAt,
        ])
      )
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="revival-verifications.csv"',
        },
      })
    }

    if (kind === "products") {
      const csv = toCsv(
        ["id", "name", "category", "city", "mrp", "selling", "stock", "retailer"],
        products.map((p) => [
          p.id,
          p.name,
          p.category,
          p.city,
          p.mrp,
          p.sellingPrice,
          p.stock,
          p.retailer,
        ])
      )
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="revival-products.csv"',
        },
      })
    }

    return NextResponse.json({ error: "Unknown export kind" }, { status: 400 })
  } catch {
    return jsonInternalError()
  }
}
