import type { Order } from "@/lib/data"

export const CUSTOMER_ORDERS_KEY = "revival-customer-orders"
export const CUSTOMER_ORDERS_EVENT = "revival-customer-orders-changed"

export function loadCustomerOrders(): Order[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(CUSTOMER_ORDERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (x): x is Order =>
        Boolean(x) &&
        typeof (x as Order).id === "string" &&
        typeof (x as Order).productId === "string"
    )
  } catch {
    return []
  }
}

export function saveCustomerOrders(orders: Order[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(orders))
  window.dispatchEvent(new Event(CUSTOMER_ORDERS_EVENT))
}

export function appendCustomerOrder(order: Order) {
  saveCustomerOrders([...loadCustomerOrders(), order])
}
