/**
 * Demo marketplace: no live Razorpay/order-payment gateway is wired yet.
 * UI toasts reference “connect Razorpay” — replace this module with real
 * server-side order + signature verification when you integrate.
 */

export type PaymentStubResult = { ok: true; orderId: string } | { ok: false; reason: string }

/** Placeholder until a gateway creates a real order and validates amounts server-side */
export function validateAmountPaise(amountPaise: number): boolean {
  return Number.isInteger(amountPaise) && amountPaise > 0
}

export function createStubPaymentIntent(_orderId: string, amountPaise: number): PaymentStubResult {
  if (!validateAmountPaise(amountPaise)) {
    return { ok: false, reason: "Invalid amount" }
  }
  return { ok: true, orderId: _orderId }
}
