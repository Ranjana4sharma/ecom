import type { NextRequest } from "next/server"

/** Browser is hitting loopback (e.g. localhost:3001). */
export function requestHostIsLoopback(req: NextRequest): boolean {
  const raw =
    req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || req.headers.get("host") || ""
  const host = raw.toLowerCase()
  return (
    host.startsWith("localhost:") ||
    host.startsWith("127.0.0.1:") ||
    host === "localhost" ||
    host === "127.0.0.1"
  )
}

/**
 * In `next dev`, allow `/admin` and `/retailer` without JWT on loopback (local dashboard preview).
 * Set `REVIVAL_ADMIN_DEV_BYPASS=0` in `.env.local` to require real logins during dev. Production unchanged.
 */
export function devDashboardAuthBypass(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.REVIVAL_ADMIN_DEV_BYPASS !== "0"
  )
}
