import { orders, products } from "@/lib/data"
import type { Order } from "@/lib/data"

export type TimelineStepState = "done" | "current" | "upcoming"

export interface OrderTimelineStep {
  key: string
  label: string
  at?: string
  state: TimelineStepState
  detail?: string
}

const STATUS_ORDER: Order["status"][] = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
]

function idx(status: Order["status"]): number {
  if (status === "cancelled") return -1
  const i = STATUS_ORDER.indexOf(status)
  return i === -1 ? 0 : i
}

export function buildOrderTimeline(order: Order): OrderTimelineStep[] {
  const sIdx = idx(order.status)
  const base: { key: string; label: string; detail?: string }[] = [
    {
      key: "placed",
      label: "Order placed",
      detail: `Customer: ${order.customerName}`,
    },
    {
      key: "confirmed",
      label: "Confirmed by retailer",
      detail: "Inventory reserved",
    },
    {
      key: "packed",
      label: "Packed & handed to partner",
      detail: order.status === "cancelled" ? "Cancelled" : undefined,
    },
    {
      key: "shipped",
      label: "In transit",
      detail: "Carrier assigned when logistics is connected",
    },
    {
      key: "delivered",
      label: "Delivered",
      detail: order.deliveryDate ? `Delivered on ${order.deliveryDate}` : undefined,
    },
  ]

  return base.map((step, i) => {
    let state: TimelineStepState = "upcoming"
    if (order.status === "cancelled" && i > 0) {
      state = i === 1 ? "current" : "upcoming"
    } else if (i < sIdx) state = "done"
    else if (i === sIdx) state = "current"
    return {
      ...step,
      at: i === 0 ? order.createdAt : undefined,
      state,
    }
  })
}

/** Placeholder until a carrier API is integrated */
export function schedulePickupMock(orderId: string): {
  partner: string
  pickupWindow: string
  trackingId: string
} {
  void orderId
  return {
    partner: "Not assigned",
    pickupWindow: "—",
    trackingId: "—",
  }
}

export function getOrderWithLogistics(orderId: string) {
  const order = orders.find((o) => o.id === orderId)
  if (!order) return null
  const product = products.find((p) => p.id === order.productId)
  const pickup = schedulePickupMock(order.id)
  return {
    order,
    product,
    timeline: buildOrderTimeline(order),
    pickup,
    returnWindowDays: 7,
  }
}
