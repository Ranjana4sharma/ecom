import * as jose from "jose"
import type { RevivalRole } from "@/lib/revival-role"

const COOKIE_NAME = "revival_session"

export function sessionCookieName() {
  return COOKIE_NAME
}

export async function signUserJwt(
  secret: string,
  sub: string,
  role: RevivalRole,
  ttlSec = 60 * 60 * 24 * 7
): Promise<string> {
  const key = new TextEncoder().encode(secret)
  return new jose.SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime(`${ttlSec}s`)
    .sign(key)
}

export async function verifyUserJwt(
  secret: string,
  token: string
): Promise<{ sub: string; role: RevivalRole } | null> {
  try {
    const key = new TextEncoder().encode(secret)
    const { payload } = await jose.jwtVerify(token, key)
    const role = payload.role as string | undefined
    const sub = payload.sub
    if (typeof sub !== "string") return null
    const r = role?.toLowerCase()?.trim()
    if (r === "admin" || r === "retailer" || r === "manager" || r === "customer") {
      return { sub, role: r }
    }
    return null
  } catch {
    return null
  }
}

export function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null
  const parts = cookieHeader.split(";").map((p) => p.trim())
  const prefix = `${name}=`
  for (const p of parts) {
    if (p.startsWith(prefix)) {
      return decodeURIComponent(p.slice(prefix.length))
    }
  }
  return null
}

/** Read revival_session JWT from a Request (API routes + server components). */
export async function getSessionFromRequest(
  req: Request,
  secret: string | undefined
): Promise<{ sub: string; role: RevivalRole } | null> {
  if (!secret) return null
  const raw = req.headers.get("cookie")
  const token = parseCookieHeader(raw, COOKIE_NAME)
  if (!token) return null
  return verifyUserJwt(secret, token)
}
