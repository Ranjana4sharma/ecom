import type { NextResponse } from "next/server"
import { sessionCookieName } from "@/lib/auth/session-token"

function opts(maxAge: number) {
  return {
    httpOnly: true as const,
    path: "/",
    sameSite: "lax" as const,
    maxAge,
    secure: process.env.NODE_ENV === "production",
  }
}

/** Must use this on the same `NextResponse` you return — `cookies()` from next/headers often drops Set-Cookie with Turbopack. */
export function attachRevivalSessionCookie(res: NextResponse, token: string, maxAgeSec: number) {
  res.cookies.set(sessionCookieName(), token, opts(maxAgeSec))
}

export function clearRevivalSessionCookieOnResponse(res: NextResponse) {
  res.cookies.set(sessionCookieName(), "", { ...opts(0), maxAge: 0 })
}
