"use client"

import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { products as seedProducts } from "@/lib/data"
import type { Product } from "@/lib/data"
import { CATALOG_CHANGED_EVENT, loadAdminProducts } from "@/lib/admin-products-storage"

/** Dispatch on window after server catalog changes so clients refetch `/api/products`. */
export const CATALOG_API_REFRESH_EVENT = "revival-catalog-api-refresh"

let clientCatalogCache: Product[] | null = null

function buildClientCatalog(): Product[] {
  const admin = loadAdminProducts().map((p) => ({
    ...p,
    listingSource: "admin" as const,
    sourceLabel: p.sourceLabel ?? "Revival marketplace",
  }))
  return [...seedProducts, ...admin]
}

function getSnapshot(): Product[] {
  if (typeof window === "undefined") {
    return seedProducts
  }
  if (clientCatalogCache === null) {
    clientCatalogCache = buildClientCatalog()
  }
  return clientCatalogCache
}

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {}
  const handler = () => {
    clientCatalogCache = null
    onStoreChange()
  }
  window.addEventListener(CATALOG_CHANGED_EVENT, handler)
  window.addEventListener("storage", handler)
  return () => {
    window.removeEventListener(CATALOG_CHANGED_EVENT, handler)
    window.removeEventListener("storage", handler)
  }
}

function getServerSnapshot(): Product[] {
  return seedProducts
}

/** Catalog: `/api/products` (Mongo) + local seed + admin localStorage. */
export function useCatalogProducts(): Product[] {
  const base = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const [apiProducts, setApiProducts] = useState<Product[]>([])
  const [apiRefreshNonce, setApiRefreshNonce] = useState(0)

  useEffect(() => {
    if (typeof window === "undefined") return
    const onRefresh = () => setApiRefreshNonce((n) => n + 1)
    window.addEventListener(CATALOG_API_REFRESH_EVENT, onRefresh)
    return () => window.removeEventListener(CATALOG_API_REFRESH_EVENT, onRefresh)
  }, [])

  useEffect(() => {
    let alive = true
    fetch("/api/products", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { products?: Product[] }) => {
        if (!alive) return
        setApiProducts(Array.isArray(d.products) ? d.products : [])
      })
      .catch(() => {
        if (alive) setApiProducts([])
      })
    return () => {
      alive = false
    }
  }, [apiRefreshNonce])

  return useMemo(() => {
    const map = new Map<string, Product>()
    for (const p of base) map.set(p.id, p)
    for (const p of apiProducts) map.set(p.id, p)
    return [...map.values()]
  }, [base, apiProducts])
}
