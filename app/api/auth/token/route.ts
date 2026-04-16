import { NextResponse } from "next/server"
import { signUserJwt } from "@/lib/auth/session-token"
import type { RevivalRole } from "@/lib/revival-role"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

const ALLOWED = new Set<string>(["admin", "retailer", "manager", "customer"])

/**
 * Issues a signed JWT for API RBAC when REVIVAL_ALLOW_TOKEN_ISSUE=1 and JWT_SECRET is set.
 * Disable in production unless used behind admin-only tooling or replaced with proper IdP.
 */
export async function POST(req: Request) {
  if (process.env.REVIVAL_ALLOW_TOKEN_ISSUE !== "1") {
    return NextResponse.json({ error: "Token issuance is disabled" }, { status: 403 })
  }

  const secret = process.env.JWT_SECRET?.trim()
  if (!secret || secret.length < 16) {
    return NextResponse.json(
      { error: "JWT_SECRET must be set (minimum 16 characters)" },
      { status: 503 }
    )
  }

  const rl = rateLimit(clientKey(req, "auth-token"), 30, 60_000)
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests", retryAfterSec: rl.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    )
  }

  let body: { sub?: unknown; role?: unknown; ttlSec?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const sub = typeof body.sub === "string" ? body.sub.trim() : ""
  const roleRaw = typeof body.role === "string" ? body.role.toLowerCase().trim() : ""
  if (!sub || sub.length > 128) {
    return NextResponse.json({ error: "sub is required (max 128 chars)" }, { status: 400 })
  }
  if (!ALLOWED.has(roleRaw)) {
    return NextResponse.json({ error: "role must be admin, retailer, manager, or customer" }, { status: 400 })
  }

  const ttlRaw = Number(body.ttlSec)
  const ttlSec = Number.isFinite(ttlRaw)
    ? Math.min(60 * 60 * 24 * 30, Math.max(300, Math.floor(ttlRaw)))
    : 60 * 60 * 24 * 7

  const token = await signUserJwt(secret, sub, roleRaw as RevivalRole, ttlSec)
  return NextResponse.json({ token, expiresInSec: ttlSec })
}
