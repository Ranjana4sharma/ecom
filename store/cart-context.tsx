"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

const STORAGE_KEY = "revival_cart_v1"

export type CartLine = { productId: string; quantity: number }

const DEFAULT_LINES: CartLine[] = []

type CartContextValue = {
  lines: CartLine[]
  count: number
  setLines: (next: CartLine[]) => void
  addItem: (productId: string, qty?: number) => void
  removeItem: (productId: string) => void
  updateQty: (productId: string, qty: number) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLinesState] = useState<CartLine[]>(DEFAULT_LINES)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setLinesState(JSON.parse(raw) as CartLine[])
    } catch {
      /* ignore */
    }
  }, [])

  const persist = useCallback((next: CartLine[]) => {
    setLinesState(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }, [])

  const setLines = useCallback(
    (next: CartLine[]) => {
      persist(next)
    },
    [persist]
  )

  const addItem = useCallback(
    (productId: string, qty = 1) => {
      setLinesState((prev) => {
        const map = new Map(prev.map((l) => [l.productId, l.quantity]))
        map.set(productId, (map.get(productId) ?? 0) + qty)
        const next = [...map.entries()].map(([productId, quantity]) => ({ productId, quantity }))
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {
          /* ignore */
        }
        return next
      })
    },
    []
  )

  const removeItem = useCallback((productId: string) => {
    setLinesState((prev) => {
      const next = prev.filter((l) => l.productId !== productId)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  const updateQty = useCallback((productId: string, qty: number) => {
    setLinesState((prev) => {
      const next = prev
        .map((l) => (l.productId === productId ? { ...l, quantity: qty } : l))
        .filter((l) => l.quantity > 0)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  const clear = useCallback(() => persist([]), [persist])

  const count = useMemo(() => lines.reduce((s, l) => s + l.quantity, 0), [lines])

  const value = useMemo(
    () => ({ lines, count, setLines, addItem, removeItem, updateQty, clear }),
    [lines, count, setLines, addItem, removeItem, updateQty, clear]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error("useCart must be used within CartProvider")
  return ctx
}
