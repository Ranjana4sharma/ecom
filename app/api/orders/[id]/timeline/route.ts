import { NextResponse } from "next/server"
import { jsonInternalError } from "@/lib/api/http"
import { requireRoles } from "@/lib/api/role"
import { getSessionFromRequest } from "@/lib/auth/session-token"
import { connectMongo } from "@/lib/db/connection"
import { Order, Product } from "@/lib/db/models"
import { dbProductToFrontend, type MongoProductLean } from "@/lib/product-mapper"
import type { Order as FeOrder } from "@/lib/data"
import { buildOrderTimeline, getOrderWithLogistics, schedulePickupMock } from "@/services/order-logistics-service"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

function mongoStatusToOrderStatus(s: string): FeOrder["status"] {
  const u = s.toUpperCase()
  const m: Record<string, FeOrder["status"]> = {
    PENDING: "pending",
    CONFIRMED: "confirmed",
    PACKED: "packed",
    SHIPPED: "shipped",
    DELIVERED: "delivered",
    CANCELLED: "cancelled",
  }
  return m[u] ?? "pending"
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const rl = rateLimit(clientKey(req, "order-timeline"), 90, 60_000)
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }

    const gate = await requireRoles(req, ["admin", "retailer", "manager", "customer"])
    if (gate instanceof NextResponse) return gate

    const { id } = await ctx.params
    const secret = process.env.JWT_SECRET?.trim()
    const sess = secret ? await getSessionFromRequest(req, secret) : null

    try {
      await connectMongo()
      const row = await Order.findById(id).populate("customerId", "displayName email phone").lean()

      if (row) {
        const pop = row.customerId as unknown as { _id: string; displayName?: string } | string | null
        const customerIdStr =
          pop && typeof pop === "object" && "_id" in pop ? String(pop._id) : String(row.customerId)

        if (gate === "customer") {
          if (!sess?.sub) {
            return NextResponse.json({ error: "Login required" }, { status: 401 })
          }
          if (customerIdStr !== sess.sub) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
          }
        }

        const customerName =
          pop && typeof pop === "object" && "displayName" in pop && pop.displayName
            ? String(pop.displayName)
            : "Customer"

        const pids = row.items.map((i) => i.productId)
        const prods = await Product.find({ _id: { $in: pids } })
          .populate("retailerId", "businessName")
          .populate("categoryId", "name")
          .lean()

        const titles = prods.map((p) => p.title).join(", ")
        const feOrder: FeOrder = {
          id: row._id as string,
          productId: row.items[0]?.productId ?? row._id,
          productName: titles || "Order",
          quantity: row.items.reduce((s, i) => s + i.quantity, 0),
          totalAmount: row.totalAmount,
          status: mongoStatusToOrderStatus(row.status),
          customerName,
          customerCity: "India",
          createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString(),
        }

        const firstRaw = prods[0]
        const product = firstRaw
          ? dbProductToFrontend({
              ...(firstRaw as unknown as MongoProductLean),
              _id: String(firstRaw._id),
            })
          : undefined
        const timeline = buildOrderTimeline(feOrder)
        const pickup = schedulePickupMock(feOrder.id)

        return NextResponse.json({
          role: gate,
          order: feOrder,
          product,
          timeline,
          pickup,
          returnWindowDays: 7,
        })
      }
    } catch {
      /* legacy fallback */
    }

    const bundle = getOrderWithLogistics(id)
    if (!bundle) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    if (gate === "customer" && secret && !sess?.sub) {
      return NextResponse.json({ error: "Login required" }, { status: 401 })
    }

    return NextResponse.json({ role: gate, ...bundle })
  } catch {
    return jsonInternalError()
  }
}
