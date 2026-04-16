export const WISHLIST_STORAGE_KEY = "revival-wishlist-product-ids"
export const WISHLIST_EVENT = "revival-wishlist-changed"

export function loadWishlistIds(): string[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x): x is string => typeof x === "string" && x.length > 0)
  } catch {
    return []
  }
}

export function saveWishlistIds(ids: string[]) {
  if (typeof window === "undefined") return
  const unique = [...new Set(ids)]
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(unique))
  window.dispatchEvent(new Event(WISHLIST_EVENT))
}

export function toggleWishlistProductId(productId: string): boolean {
  const cur = loadWishlistIds()
  const has = cur.includes(productId)
  const next = has ? cur.filter((id) => id !== productId) : [...cur, productId]
  saveWishlistIds(next)
  return !has
}

export function removeWishlistProductId(productId: string) {
  const cur = loadWishlistIds()
  saveWishlistIds(cur.filter((id) => id !== productId))
}
