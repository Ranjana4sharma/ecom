"use client"

import type { ReactNode } from "react"
import { ThemeProvider } from "@/components/theme-provider"
import { CartProvider } from "@/store/cart-context"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      storageKey="revival-theme"
      disableTransitionOnChange
    >
      <CartProvider>
        <div className="min-w-0 overflow-x-hidden">{children}</div>
      </CartProvider>
    </ThemeProvider>
  )
}
