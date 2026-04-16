import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { verifyUserJwt } from "@/lib/auth/session-token"
import { devDashboardAuthBypass, requestHostIsLoopback } from "@/lib/is-localhost-request"

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname

  if (
    devDashboardAuthBypass() &&
    requestHostIsLoopback(req) &&
    (path.startsWith("/admin") || path.startsWith("/retailer"))
  ) {
    return NextResponse.next()
  }

  const secret = process.env.JWT_SECRET?.trim()
  if (!secret || secret.length < 8) {
    return NextResponse.next()
  }

  const token = req.cookies.get("revival_session")?.value
  const session = token ? await verifyUserJwt(secret, token) : null

  const needRole = (
    prefix: string,
    allowed: "admin" | "retailer" | "manager" | ("admin" | "retailer" | "manager")[]
  ) => {
    const roles = Array.isArray(allowed) ? allowed : [allowed]
    if (!path.startsWith(prefix)) return null
    if (!session || !roles.includes(session.role as "admin" | "retailer" | "manager")) {
      const url = req.nextUrl.clone()
      url.pathname = "/auth/login"
      url.searchParams.set("next", path)
      return NextResponse.redirect(url)
    }
    return null
  }

  const adminBlock = needRole("/admin", "admin")
  if (adminBlock) return adminBlock

  const managerBlock = needRole("/manager", "manager")
  if (managerBlock) return managerBlock

  const retailerBlock = needRole("/retailer", "retailer")
  if (retailerBlock) return retailerBlock

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/manager",
    "/manager/:path*",
    "/retailer",
    "/retailer/:path*",
  ],
}
