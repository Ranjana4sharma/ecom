import { NextResponse } from "next/server"
import { getSessionFromRequest, verifyUserJwt } from "@/lib/auth/session-token"
import { ROLE_HEADER, type RevivalRole } from "@/lib/revival-role"

export type { RevivalRole }
export { ROLE_HEADER }

function parseLegacyRoleHeader(req: Request): RevivalRole | null {
  const raw = req.headers.get(ROLE_HEADER)?.toLowerCase().trim()
  if (raw === "admin" || raw === "retailer" || raw === "manager" || raw === "customer") {
    return raw
  }
  return null
}

export async function getRequestRole(req: Request): Promise<RevivalRole | null> {
  const secret = process.env.JWT_SECRET?.trim()
  if (secret) {
    const fromCookie = await getSessionFromRequest(req, secret)
    if (fromCookie) return fromCookie.role

    const auth = req.headers.get("authorization")
    if (auth?.startsWith("Bearer ")) {
      const token = auth.slice(7).trim()
      if (token) {
        const p = await verifyUserJwt(secret, token)
        if (p) return p.role
      }
    }
  }

  return parseLegacyRoleHeader(req)
}

export async function requireRoles(
  req: Request,
  allowed: RevivalRole[]
): Promise<RevivalRole | NextResponse> {
  const role = await getRequestRole(req)
  if (!role || !allowed.includes(role)) {
    return NextResponse.json(
      {
        error: "Forbidden",
        hint: `Login with a ${allowed.join("/")} account or send ${ROLE_HEADER} in demo mode.`,
      },
      { status: 403 }
    )
  }
  return role
}
