"use client"

import type { LucideIcon } from "lucide-react"
import {
  LayoutDashboard,
  Package,
  Plus,
  ShoppingBag,
  FileCheck,
  BarChart3,
  Settings,
} from "lucide-react"

export type RetailerNavItem = {
  label: string
  href: string
  icon: LucideIcon
}

export const retailerNavItems: RetailerNavItem[] = [
  { label: "Dashboard", href: "/retailer", icon: LayoutDashboard },
  { label: "My Products", href: "/retailer/products", icon: Package },
  { label: "Add Product", href: "/retailer/add-product", icon: Plus },
  { label: "Orders", href: "/retailer/orders", icon: ShoppingBag },
  { label: "Verifications", href: "/retailer/verifications", icon: FileCheck },
  { label: "Analytics", href: "/retailer/analytics", icon: BarChart3 },
  { label: "Settings", href: "/retailer/settings", icon: Settings },
]
