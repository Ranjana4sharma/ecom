import { NextResponse } from "next/server"
import { requireRoles } from "@/lib/api/role"
import { connectMongo } from "@/lib/db/connection"
import { Category, Product, RetailerProfile } from "@/lib/db/models"
import { dbProductToFrontend, type MongoProductLean } from "@/lib/product-mapper"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

/**
 * POST — Admin creates a live marketplace listing (MongoDB, APPROVED).
 * Body: { name, description?, category, city?, mrp, sellingPrice, purchasePrice?, stock?, imageUrl?, retailerId }
 */
export async function POST(req: Request) {
  const gate = await requireRoles(req, ["admin"])
  if (gate instanceof NextResponse) return gate

  const rl = rateLimit(clientKey(req, "admin-product-create"), 120, 60_000)
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const o = body as Record<string, unknown>
  const name = String(o.name ?? "").trim()
  const description = String(o.description ?? "").trim()
  const categoryName = String(o.category ?? "").trim()
  const city = String(o.city ?? "").trim() || "Mumbai"
  const imageUrl = String(o.imageUrl ?? "").trim()
  const retailerId = String(o.retailerId ?? "").trim()
  const mrp = Number(o.mrp)
  const sellingPrice = Number(o.sellingPrice)
  let purchasePrice = Number(o.purchasePrice)
  const stock = Math.max(0, Math.floor(Number(o.stock) || 0))

  if (!name) {
    return NextResponse.json({ error: "Product name is required" }, { status: 400 })
  }
  if (!categoryName) {
    return NextResponse.json({ error: "Category is required" }, { status: 400 })
  }
  if (!retailerId) {
    return NextResponse.json({ error: "Retailer is required" }, { status: 400 })
  }
  if (!(mrp > 0) || !(sellingPrice > 0)) {
    return NextResponse.json(
      { error: "MRP and selling price must be greater than 0" },
      { status: 400 }
    )
  }
  if (sellingPrice > mrp) {
    return NextResponse.json({ error: "Selling price cannot exceed MRP" }, { status: 400 })
  }
  if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) {
    purchasePrice = Math.round(sellingPrice * 0.65)
  }

  try {
    await connectMongo()
    const retailer = await RetailerProfile.findById(retailerId).lean()
    if (!retailer) {
      return NextResponse.json({ error: "Unknown retailer" }, { status: 400 })
    }

    const slug = slugifyName(categoryName)
    const cat =
      (await Category.findOne({ name: categoryName }).lean()) ??
      (await Category.findOne({ slug }).lean())

    if (!cat?._id) {
      return NextResponse.json(
        { error: "Unknown category — use a category that exists in the database" },
        { status: 400 }
      )
    }

    const image =
      imageUrl ||
      `https://picsum.photos/seed/${encodeURIComponent(name)}/800/800`

    const created = await Product.create({
      retailerId,
      categoryId: cat._id,
      title: name,
      description: description || undefined,
      image,
      mrp,
      purchasePrice,
      sellingPrice,
      stock,
      city,
      verifiedFlag: true,
      verifyStatus: "APPROVED",
    })

    const lean = await Product.findById(created._id)
      .populate("categoryId", "name")
      .populate("retailerId", "businessName")
      .lean()

    const product = dbProductToFrontend({
      ...(lean as unknown as MongoProductLean),
      _id: String(created._id),
    })

    return NextResponse.json({ product })
  } catch {
    return NextResponse.json({ error: "Could not create product" }, { status: 500 })
  }
}
