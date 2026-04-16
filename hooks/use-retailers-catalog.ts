"use client"

import { useSyncExternalStore } from "react"
import { retailers as seedRetailers } from "@/lib/data"
import type { Retailer } from "@/lib/data"
import { RETAILERS_CHANGED_EVENT, loadAdminRetailers } from "@/lib/admin-retailers-storage"

let clientRetailersCache: Retailer[] | null = null

function buildMergedRetailers(): Retailer[] {
  const admin = loadAdminRetailers().map((r) => ({
    ...r,
    listingSource: "admin" as const,
    sourceLabel: r.sourceLabel ?? "Revival marketplace",
  }))
  return [...seedRetailers, ...admin]
}

function getSnapshot(): Retailer[] {
  if (typeof window === "undefined") {
    return seedRetailers
  }
  if (clientRetailersCache === null) {
    clientRetailersCache = buildMergedRetailers()
  }
  return clientRetailersCache
}

function subscribe(onChange: () => void) {
  if (typeof window === "undefined") return () => {}
  const handler = () => {
    clientRetailersCache = null
    onChange()
  }
  window.addEventListener(RETAILERS_CHANGED_EVENT, handler)
  window.addEventListener("storage", handler)
  return () => {
    window.removeEventListener(RETAILERS_CHANGED_EVENT, handler)
    window.removeEventListener("storage", handler)
  }
}

function getServerSnapshot(): Retailer[] {
  return seedRetailers
}

/** Merged retailers: seed (`lib/data`) + admin-added (localStorage). */
export function useRetailersCatalog(): Retailer[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
