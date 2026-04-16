import type { Product } from "@/lib/data"

export function similarProducts(product: Product, catalog: Product[], limit = 4): Product[] {
  const anchor = product.sellingPrice || 1
  const scored = catalog
    .filter((p) => p.id !== product.id)
    .map((p) => {
      let score = 0
      if (p.category === product.category) score += 3
      const priceDelta = Math.abs(p.sellingPrice - anchor) / anchor
      score += Math.max(0, 2 - priceDelta * 2)
      if (p.retailerId === product.retailerId) score += 0.5
      return { p, score }
    })
    .sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((s) => s.p)
}
