import { NextResponse } from "next/server"
import { Order, Product } from "@/lib/db/models"
import { resolveRetailerProfileId } from "@/lib/api/retailer-scope"

export const runtime = "nodejs"

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params
    if (!id?.trim()) {
      return NextResponse.json({ error: "Missing product id" }, { status: 400 })
    }

    const retailerProfileId = await resolveRetailerProfileId(_req)
    if (!retailerProfileId) {
      return NextResponse.json({ error: "Retailer session required" }, { status: 401 })
    }

    const product = await Product.findOne({ _id: id.trim(), retailerId: retailerProfileId }).lean()
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    const hasOrders = await Order.exists({ "items.productId": id.trim() })
    if (hasOrders) {
      return NextResponse.json(
        { error: "This product is on customer — archive instead when supported." },
        { status: 409 }
      )
    }

    await Product.deleteOne({ _id: id.trim(), retailerId: retailerProfileId })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 })
  }
}
