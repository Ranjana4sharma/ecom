import { NextResponse } from "next/server"
import { clearRevivalSessionCookieOnResponse } from "@/lib/auth/cookie-response"

export const runtime = "nodejs"

export async function POST() {
  const res = NextResponse.json({ ok: true })
  clearRevivalSessionCookieOnResponse(res)
  return res
}
