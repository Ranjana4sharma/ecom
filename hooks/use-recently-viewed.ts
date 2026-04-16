"use client"

import { useCallback, useEffect, useState } from "react"

const KEY = "revival_recently_viewed"
const MAX = 12

export function useRecentlyViewed() {
  const [ids, setIds] = useState<string[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) setIds(JSON.parse(raw) as string[])
    } catch {
      setIds([])
    }
  }, [])

  const remember = useCallback((id: string) => {
    setIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, MAX)
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  return { ids, remember }
}
