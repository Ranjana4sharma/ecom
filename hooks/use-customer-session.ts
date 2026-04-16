"use client"

import { useCallback, useEffect, useState } from "react"
import {
  CUSTOMER_SESSION_EVENT,
  clearCustomerSession,
  loadCustomerSession,
  type CustomerSession,
} from "@/lib/customer-session-storage"

export function useCustomerSession() {
  const [session, setSession] = useState<CustomerSession>({ loggedIn: false })

  const refresh = useCallback(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then(
        (d: {
          user?: {
            displayName?: string | null
            email?: string | null
            phone?: string | null
          } | null
        }) => {
          if (d.user?.displayName) {
            setSession({
              loggedIn: true,
              displayName: d.user.displayName,
              email: d.user.email ?? undefined,
              phone: d.user.phone ?? undefined,
              loggedInAt: new Date().toISOString(),
            })
          } else {
            const local = loadCustomerSession()
            setSession(local.loggedIn ? local : { loggedIn: false })
          }
        }
      )
      .catch(() => {
        setSession(loadCustomerSession())
      })
  }, [])

  useEffect(() => {
    refresh()
    const onChange = () => refresh()
    window.addEventListener(CUSTOMER_SESSION_EVENT, onChange)
    return () => window.removeEventListener(CUSTOMER_SESSION_EVENT, onChange)
  }, [refresh])

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" })
    } catch {
      /* ignore */
    }
    clearCustomerSession()
    setSession({ loggedIn: false })
  }, [])

  return { session, logout, isLoggedIn: session.loggedIn === true, refresh }
}
