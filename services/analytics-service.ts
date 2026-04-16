import { orders, products, retailers, verifications } from "@/lib/data"

export interface DashboardFilters {
  from?: string
  to?: string
  category?: string
  region?: string
}

function inRange(isoDate: string, from?: string, to?: string): boolean {
  if (!from && !to) return true
  const d = isoDate.slice(0, 10)
  if (from && d < from) return false
  if (to && d > to) return false
  return true
}

export function computeAdminAnalytics(filters: DashboardFilters) {
  const { from, to, category, region } = filters

  const filteredOrders = orders.filter((o) => inRange(o.createdAt, from, to))
  const filteredProducts = products.filter((p) => {
    if (category && p.category !== category) return false
    if (region && p.city !== region) return false
    return true
  })

  const productIds = new Set(filteredProducts.map((p) => p.id))
  const ordersForSlice = filteredOrders.filter((o) => productIds.has(o.productId))

  const revenue = ordersForSlice.reduce((s, o) => s + o.totalAmount, 0)
  const approvalRate =
    verifications.length === 0
      ? 0
      : Math.round(
          (verifications.filter((v) => v.status === "approved").length / verifications.length) * 100
        )

  const salesByStatus = ordersForSlice.reduce(
    (acc, o) => {
      acc[o.status] = (acc[o.status] ?? 0) + o.totalAmount
      return acc
    },
    {} as Record<string, number>
  )

  return {
    revenue,
    orderCount: ordersForSlice.length,
    approvalRate,
    retailers: retailers.length,
    productsListed: filteredProducts.length,
    salesByStatus,
  }
}

export function computeRetailerAnalytics(retailerId: string, filters: DashboardFilters) {
  const { from, to, category } = filters
  const mine = products.filter((p) => p.retailerId === retailerId)
  const plist = category ? mine.filter((p) => p.category === category) : mine
  const ids = new Set(plist.map((p) => p.id))
  const ords = orders.filter((o) => ids.has(o.productId) && inRange(o.createdAt, from, to))
  const revenue = ords.reduce((s, o) => s + o.totalAmount, 0)

  const viewsPerProduct = plist.map((p) => ({
    productId: p.id,
    name: p.name,
    views: 0,
    conversion: 0,
  }))

  return {
    revenue,
    orders: ords.length,
    activeListings: plist.length,
    viewsPerProduct,
  }
}
