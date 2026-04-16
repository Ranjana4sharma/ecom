import { NextResponse } from "next/server"
import { Order, Product } from "@/lib/db/models"
import { resolveRetailerProfileId } from "@/lib/api/retailer-scope"
import { formatPrice } from "@/lib/data"

export const runtime = "nodejs"

function statusLabel(s: string): string {
  const u = s.toUpperCase()
  const words = u.toLowerCase().split("_").filter(Boolean)
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
}

export async function GET(req: Request) {
  try {
    const retailerId = await resolveRetailerProfileId(req)
    if (!retailerId) {
      return NextResponse.json({ error: "Retailer session required" }, { status: 401 })
    }

    const productIds = await Product.find({ retailerId }).distinct("_id")
    const idStrings = productIds.map((id) => String(id))
    if (idStrings.length === 0) {
      return NextResponse.json({ orders: [] })
    }

    const rows = await Order.find({ "items.productId": { $in: idStrings } })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean()

    const allLineProductIds = [...new Set(rows.flatMap((o) => o.items.map((i) => String(i.productId))))]
    const titles = await Product.find({ _id: { $in: allLineProductIds } })
      .select("title")
      .lean()
    const titleById = new Map(titles.map((t) => [String(t._id), t.title ?? "Product"]))

    const orders = rows.map((o) => {
      const items = o.items.map((it) => ({
        productId: String(it.productId),
        title: titleById.get(String(it.productId)) ?? "Product",
        quantity: it.quantity,
        unitPrice: it.unitPrice,
      }))
      return {
        id: String(o._id),
        status: String(o.status),
        statusLabel: statusLabel(String(o.status)),
        totalAmount: o.totalAmount,
        totalLabel: formatPrice(o.totalAmount),
        createdAt: o.createdAt ? new Date(o.createdAt).toISOString() : "",
        itemCount: items.reduce((s, i) => s + i.quantity, 0),
        items,
      }
    })

    return NextResponse.json({ orders })
  } catch {
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 })
  }
}
