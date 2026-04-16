import type { Product } from "@/lib/data"

export const ADMIN_PRODUCTS_STORAGE_KEY = "revival-admin-products"
export const CATALOG_CHANGED_EVENT = "revival-catalog-changed"

export function emitCatalogChanged() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new Event(CATALOG_CHANGED_EVENT))
}

export function loadAdminProducts(): Product[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(ADMIN_PRODUCTS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x): x is Product => Boolean(x) && typeof (x as Product).id === "string")
  } catch {
    return []
  }
}

export function saveAdminProducts(items: Product[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(ADMIN_PRODUCTS_STORAGE_KEY, JSON.stringify(items))
  emitCatalogChanged()
}

export function appendAdminProduct(product: Product) {
  const next = [...loadAdminProducts(), product]
  saveAdminProducts(next)
}

/** Remove one admin-stored listing by id. Seed catalog products are not in storage — returns false if id missing. */
export function removeAdminProductById(id: string): boolean {
  const cur = loadAdminProducts()
  const next = cur.filter((p) => p.id !== id)
  if (next.length === cur.length) return false
  saveAdminProducts(next)
  return true
}
