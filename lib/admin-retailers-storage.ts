import type { Retailer } from "@/lib/data"

export const ADMIN_RETAILERS_STORAGE_KEY = "revival-admin-retailers"
export const RETAILERS_CHANGED_EVENT = "revival-retailers-changed"

export function emitRetailersChanged() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new Event(RETAILERS_CHANGED_EVENT))
}

export function loadAdminRetailers(): Retailer[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(ADMIN_RETAILERS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x): x is Retailer => Boolean(x) && typeof (x as Retailer).id === "string")
  } catch {
    return []
  }
}

export function saveAdminRetailers(items: Retailer[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(ADMIN_RETAILERS_STORAGE_KEY, JSON.stringify(items))
  emitRetailersChanged()
}

export function appendAdminRetailer(retailer: Retailer) {
  saveAdminRetailers([...loadAdminRetailers(), retailer])
}

export function removeAdminRetailerById(id: string): boolean {
  const cur = loadAdminRetailers()
  const next = cur.filter((r) => r.id !== id)
  if (next.length === cur.length) return false
  saveAdminRetailers(next)
  return true
}
