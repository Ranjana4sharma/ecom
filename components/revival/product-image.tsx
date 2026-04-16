"use client"

import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import type { Product } from "@/lib/data"

const FALLBACK = "/placeholder.svg"

/** Deterministic CDN image — loads reliably if Unsplash fails */
function picsumFallbackUrl(productId: string) {
  return `https://picsum.photos/seed/revival-${productId}/800/800`
}

type Props = {
  product: Pick<Product, "id" | "name" | "image">
  className?: string
  sizes?: string
  priority?: boolean
}

type Phase = "primary" | "picsum" | "placeholder"

/** Parent must be `relative` with defined size (e.g. aspect-square or h-24 w-24). */
export function ProductImage({ product, className, sizes, priority }: Props) {
  const picsum = useMemo(() => picsumFallbackUrl(product.id), [product.id])
  const [phase, setPhase] = useState<Phase>("primary")

  useEffect(() => {
    setPhase("primary")
  }, [product.id, product.image])

  const src =
    phase === "primary"
      ? product.image
      : phase === "picsum"
        ? picsum
        : FALLBACK

  return (
    <Image
      src={src}
      alt={product.name}
      fill
      sizes={sizes ?? "(max-width: 768px) 50vw, 33vw"}
      className={cn("object-cover", className)}
      priority={priority}
      /* Unsplash / network flakes — try picsum, then local placeholder */
      /* Stop at placeholder so a broken /placeholder.svg cannot loop onError */
      onError={() => {
        setPhase((p) => {
          if (p === "placeholder") return p
          if (p === "primary") return "picsum"
          return "placeholder"
        })
      }}
    />
  )
}
