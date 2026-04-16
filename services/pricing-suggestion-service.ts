import type { Product } from "@/lib/data"

/**
 * Heuristic selling-price hint from category margins vs MRP.
 * Replace with demand signals and live competitor data when available.
 */
const CATEGORY_BENCHMARK_OFF_MRP: Record<string, number> = {
  Electronics: 0.55,
  Fashion: 0.62,
  "Home & Kitchen": 0.52,
  "Beauty & Personal Care": 0.58,
  "Sports & Fitness": 0.54,
  "Books & Stationery": 0.48,
  "Toys & Games": 0.5,
  Footwear: 0.57,
}

export function suggestSellingPrice(product: Product, purchasePrice: number) {
  const targetOff =
    CATEGORY_BENCHMARK_OFF_MRP[product.category] ?? 0.55
  const fromMrp = Math.round(product.mrp * (1 - targetOff))
  const marginFloor = Math.round(purchasePrice * 1.08)
  const recommended = Math.max(fromMrp, marginFloor, Math.round(product.sellingPrice * 0.98))
  return {
    recommended,
    rationale: `Category benchmark ~${Math.round(targetOff * 100)}% off MRP with minimum ~8% over purchase for ops.`,
    competitorAnchor: Math.round(product.mrp * (1 - targetOff - 0.03)),
  }
}
