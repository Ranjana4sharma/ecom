export const CUSTOMER_SESSION_KEY = "revival-customer-session"
export const CUSTOMER_SESSION_EVENT = "revival-customer-session-changed"

export type CustomerSession =
  | { loggedIn: false }
  | {
      loggedIn: true
      displayName: string
      email?: string
      phone?: string
      loggedInAt: string
    }

export function loadCustomerSession(): CustomerSession {
  if (typeof window === "undefined") return { loggedIn: false }
  try {
    const raw = localStorage.getItem(CUSTOMER_SESSION_KEY)
    if (!raw) return { loggedIn: false }
    const o = JSON.parse(raw) as Record<string, unknown>
    if (o.loggedIn !== true) return { loggedIn: false }
    const displayName = typeof o.displayName === "string" ? o.displayName.trim() : ""
    if (!displayName) return { loggedIn: false }
    return {
      loggedIn: true,
      displayName,
      email: typeof o.email === "string" ? o.email : undefined,
      phone: typeof o.phone === "string" ? o.phone : undefined,
      loggedInAt: typeof o.loggedInAt === "string" ? o.loggedInAt : new Date().toISOString(),
    }
  } catch {
    return { loggedIn: false }
  }
}

export function saveCustomerSession(input: {
  displayName: string
  email?: string
  phone?: string
}) {
  if (typeof window === "undefined") return
  const payload = {
    loggedIn: true,
    displayName: input.displayName.trim(),
    email: input.email?.trim() || undefined,
    phone: input.phone?.trim() || undefined,
    loggedInAt: new Date().toISOString(),
  }
  localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify(payload))
  window.dispatchEvent(new Event(CUSTOMER_SESSION_EVENT))
}

export function clearCustomerSession() {
  if (typeof window === "undefined") return
  localStorage.removeItem(CUSTOMER_SESSION_KEY)
  window.dispatchEvent(new Event(CUSTOMER_SESSION_EVENT))
}
