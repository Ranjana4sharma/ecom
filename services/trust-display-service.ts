import type { Product, Retailer } from "@/lib/data"

export interface ProductTrustDisplay {
  headline: string
  authenticityScore: number
  ocrConfidence: number
  managerVerified: boolean
  managerLabel: string
  retailerTrustScore: number
  retailerRatingStars: number
  billReference?: string
}

export function getTrustForProduct(
  product: Product,
  retailersCatalog: Retailer[]
): ProductTrustDisplay {
  const retailer = retailersCatalog.find((r) => r.id === product.retailerId)
  const retailerTrustScore = retailer?.trustScore ?? 0
  const managerVerified = Boolean(product.verified && retailer?.verified)

  return {
    headline: managerVerified ? "Verified in catalog" : "Standard listing",
    authenticityScore: 0,
    ocrConfidence: 0,
    managerVerified,
    managerLabel: managerVerified
      ? "Flagged as verified for this seller in your catalog."
      : "Add bill verification or manager review when your pipeline is connected.",
    retailerTrustScore,
    retailerRatingStars:
      retailerTrustScore > 0
        ? Number(Math.min(5, Math.max(0, retailerTrustScore / 20)).toFixed(1))
        : 0,
    billReference: undefined,
  }
}
