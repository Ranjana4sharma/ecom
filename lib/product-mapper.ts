import type { Product } from "@/lib/data"

type RetailerRef = { _id: string; businessName: string }
type CategoryRef = { _id: string; name: string } | null

export type MongoProductLean = {
  _id: string
  title: string
  description?: string | null
  image?: string | null
  mrp: number
  purchasePrice: number
  sellingPrice: number
  stock: number
  city: string
  verifiedFlag: boolean
  verifyStatus: string
  retailerId: string | RetailerRef
  categoryId?: string | CategoryRef | null
  createdAt?: Date
}

export function dbProductToFrontend(p: MongoProductLean): Product {
  const retailer: RetailerRef =
    typeof p.retailerId === "object" && p.retailerId && "businessName" in p.retailerId
      ? p.retailerId
      : { _id: typeof p.retailerId === "string" ? p.retailerId : "", businessName: "Seller" }

  const category: CategoryRef =
    p.categoryId && typeof p.categoryId === "object" && "name" in p.categoryId
      ? p.categoryId
      : null

  const discountPct =
    p.mrp > 0 ? Math.max(0, Math.round((1 - p.sellingPrice / p.mrp) * 100)) : 0

  return {
    id: p._id,
    name: p.title,
    description: p.description ?? "",
    category: category?.name ?? "General",
    mrp: p.mrp,
    sellingPrice: p.sellingPrice,
    purchasePrice: p.purchasePrice,
    discount: discountPct,
    rating: 4.5,
    reviews: 0,
    image: p.image ?? "/images/revival-logo.png",
    retailer: retailer.businessName,
    retailerId: retailer._id,
    city: p.city,
    verified: p.verifiedFlag,
    stock: p.stock,
    badge:
      p.verifyStatus === "PENDING"
        ? "Pending verification"
        : p.verifyStatus === "APPROVED"
          ? p.verifiedFlag
            ? "Verified Dead Stock"
            : "Live listing"
          : undefined,
    createdAt: (p.createdAt ?? new Date()).toISOString(),
    listingSource: "admin",
    sourceLabel: "Revival marketplace",
  }
}
