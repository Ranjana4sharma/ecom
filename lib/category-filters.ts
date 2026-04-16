import { categories } from "@/lib/data"

const CANONICAL = new Set(categories.map((c) => c.name))

/**
 * Maps short nav / URL labels to `Product.category` values (must match `categories[].name`).
 */
const QUERY_TO_CANONICAL: Record<string, string> = {
  electronics: "Electronics",
  fashion: "Fashion",
  "home & kitchen": "Home & Kitchen",
  footwear: "Footwear",
  beauty: "Beauty & Personal Care",
  "beauty & personal care": "Beauty & Personal Care",
  sports: "Sports & Fitness",
  "sports & fitness": "Sports & Fitness",
  books: "Books & Stationery",
  "books & stationery": "Books & Stationery",
  toys: "Toys & Games",
  "toys & games": "Toys & Games",
}

/** Resolve one query segment to a canonical category name, or null if unknown */
export function resolveCategoryQueryParam(segment: string): string | null {
  const t = segment.trim()
  if (!t) return null
  if (CANONICAL.has(t)) return t
  const viaAlias = QUERY_TO_CANONICAL[t.toLowerCase()]
  if (viaAlias && CANONICAL.has(viaAlias)) return viaAlias
  const fuzzy = categories.find(
    (c) =>
      c.name.toLowerCase() === t.toLowerCase() ||
      c.name.toLowerCase().startsWith(t.toLowerCase() + " ")
  )
  return fuzzy ? fuzzy.name : null
}

/** Parse URL category param(s) into unique canonical names */
export function canonicalCategoriesFromParams(segments: string[]): string[] {
  const out: string[] = []
  for (const s of segments) {
    const resolved = resolveCategoryQueryParam(s)
    if (resolved) out.push(resolved)
  }
  return [...new Set(out)]
}
