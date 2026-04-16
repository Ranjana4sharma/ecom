import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { Category, Product } from "@/lib/db/models"
import { dbProductToFrontend, type MongoProductLean } from "@/lib/product-mapper"
import { resolveRetailerProfileId } from "@/lib/api/retailer-scope"

export const runtime = "nodejs"

function extFromMime(mime: string): string {
  if (mime === "image/jpeg") return "jpg"
  if (mime === "image/png") return "png"
  if (mime === "image/webp") return "webp"
  if (mime === "image/gif") return "gif"
  if (mime === "image/heic" || mime === "image/heif") return "heic"
  return "img"
}

export async function POST(req: Request) {
  try {
    const retailerProfileId = await resolveRetailerProfileId(req)
    if (!retailerProfileId) {
      return NextResponse.json(
        { error: "Retailer session required" },
        { status: 401 }
      )
    }

    const ct = req.headers.get("content-type") || ""
    if (!ct.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "Expected multipart/form-data" },
        { status: 400 }
      )
    }

    const form = await req.formData()
    const title = String(form.get("title") ?? "").trim()
    const description = String(form.get("description") ?? "").trim()
    const categorySlug = String(form.get("categorySlug") ?? "").trim()
    const mrp = Number(form.get("mrp"))
    const purchasePrice = Number(form.get("purchasePrice"))
    const sellingPrice = Number(form.get("sellingPrice"))
    const stock = Math.max(0, Math.floor(Number(form.get("stock")) || 0))

    if (!title) {
      return NextResponse.json({ error: "Product name is required" }, { status: 400 })
    }
    if (!categorySlug) {
      return NextResponse.json({ error: "Category is required" }, { status: 400 })
    }
    if (!(mrp > 0) || !(purchasePrice > 0) || !(sellingPrice > 0)) {
      return NextResponse.json(
        { error: "MRP, purchase price, and selling price must be valid numbers greater than 0" },
        { status: 400 }
      )
    }
    if (sellingPrice > mrp) {
      return NextResponse.json(
        { error: "Selling price cannot exceed MRP" },
        { status: 400 }
      )
    }

    const category = await Category.findOne({ slug: categorySlug }).lean()
    if (!category?._id) {
      return NextResponse.json(
        { error: "Unknown category — pick a category from the list" },
        { status: 400 }
      )
    }

    let imageUrl: string | undefined
    for (let i = 0; i < 4; i++) {
      const part = form.get(`image${i}`)
      if (!(part instanceof File) || part.size <= 0) continue
      if (!part.type.startsWith("image/")) {
        return NextResponse.json({ error: `Image ${i + 1} must be an image file` }, { status: 400 })
      }
      if (part.size > 8 * 1024 * 1024) {
        return NextResponse.json({ error: "Each image must be 8MB or smaller" }, { status: 400 })
      }
      const buf = Buffer.from(await part.arrayBuffer())
      const ext = extFromMime(part.type)
      const dir = join(process.cwd(), "public", "uploads", "products", retailerProfileId)
      await mkdir(dir, { recursive: true })
      const name = `${randomUUID()}.${ext}`
      await writeFile(join(dir, name), buf)
      imageUrl = `/uploads/products/${retailerProfileId}/${name}`
      break
    }

    const fallbackImage = `https://picsum.photos/seed/${encodeURIComponent(title)}/800/800`

    const created = await Product.create({
      retailerId: retailerProfileId,
      categoryId: category._id,
      title,
      description: description || undefined,
      image: imageUrl ?? fallbackImage,
      mrp,
      purchasePrice,
      sellingPrice,
      stock,
      /* Publish to storefront immediately; bill/KYC can still refine verifiedFlag later. */
      verifyStatus: "APPROVED",
      verifiedFlag: false,
    })

    const lean = await Product.findById(created._id)
      .populate("categoryId", "name")
      .populate("retailerId", "businessName")
      .lean()

    const base = dbProductToFrontend({
      ...(lean as unknown as MongoProductLean),
      _id: String(created._id),
    })

    return NextResponse.json({
      product: {
        ...base,
        verifyStatus: String(
          (lean as MongoProductLean | null)?.verifyStatus ?? "PENDING"
        ),
      },
    })
  } catch {
    return NextResponse.json({ error: "Could not create product" }, { status: 500 })
  }
}

export async function GET(req: Request) {
  try {
    const retailerProfileId = await resolveRetailerProfileId(req)
    if (!retailerProfileId) {
      return NextResponse.json(
        {
          error: "Retailer session required",
          hint: "Log in as a retailer or use localhost dev with a seeded DB.",
        },
        { status: 401 }
      )
    }

    const rows = await Product.find({ retailerId: retailerProfileId })
      .populate("categoryId", "name")
      .sort({ createdAt: -1 })
      .lean()

    const products = rows.map((doc) => {
      const row = doc as unknown as MongoProductLean
      const base = dbProductToFrontend({
        ...row,
        _id: String(doc._id),
      })
      return {
        ...base,
        verifyStatus: String(row.verifyStatus ?? "PENDING"),
      }
    })

    return NextResponse.json({ products })
  } catch {
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 })
  }
}
