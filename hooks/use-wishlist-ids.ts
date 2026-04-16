"use client"

import { useCallback, useEffect, useState } from "react"
import {
  WISHLIST_EVENT,
  loadWishlistIds,
  removeWishlistProductId,
  saveWishlistIds,
  toggleWishlistProductId,
} from "@/lib/wishlist-storage"

export function useWishlistIds() {
  const [ids, setIds] = useState<string[]>([])

  useEffect(() => {
    setIds(loadWishlistIds())
    const onChange = () => setIds(loadWishlistIds())
    window.addEventListener(WISHLIST_EVENT, onChange)
    return () => window.removeEventListener(WISHLIST_EVENT, onChange)
  }, [])

  const toggle = useCallback((productId: string) => {
    toggleWishlistProductId(productId)
    setIds(loadWishlistIds())
  }, [])

  const remove = useCallback((productId: string) => {
    removeWishlistProductId(productId)
    setIds(loadWishlistIds())
  }, [])

  const clear = useCallback(() => {
    saveWishlistIds([])
    setIds([])
  }, [])

  return { ids, has: (id: string) => ids.includes(id), toggle, remove, clear }
}
