import { NextResponse } from "next/server"
import { connectMongo } from "@/lib/db/connection"
import { Product } from "@/lib/db/models"
import { dbProductToFrontend, type MongoProductLean } from "@/lib/product-mapper"

export const runtime = "nodejs"

export async function GET() {
  try {
    await connectMongo()
    /* Live catalog: approved + pending review. Rejected listings stay off the site. */
    const rows = await Product.find({ verifyStatus: { $ne: "REJECTED" } })
      .populate("retailerId", "businessName")
      .populate("categoryId", "name")
      .sort({ createdAt: -1 })
      .lean()

    const products = rows.map((doc) =>
      dbProductToFrontend({
        ...(doc as unknown as MongoProductLean),
        _id: String(doc._id),
      })
    )
    return NextResponse.json({ products })
  } catch {
    return NextResponse.json({ products: [] as unknown[] })
  }
}
