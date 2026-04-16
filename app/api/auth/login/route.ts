import { NextResponse } from "next/server"
import { z } from "zod"
import { verifyPassword } from "@/lib/auth/password"
import { attachRevivalSessionCookie } from "@/lib/auth/cookie-response"
import { signUserJwt } from "@/lib/auth/session-token"
import { connectMongo } from "@/lib/db/connection"
import { User } from "@/lib/db/models"
import { prismaRoleToRevival } from "@/lib/revival-role"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

const bodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: Request) {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret || secret.length < 16) {
    return NextResponse.json({ error: "Server misconfigured (JWT_SECRET)" }, { status: 503 })
  }

  const rl = rateLimit(clientKey(req, "auth-login"), 40, 60_000)
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many attempts", retryAfterSec: rl.retryAfterSec },
      { status: 429 }
    )
  }

  let json: unknown
  try {
    json = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid credentials format" }, { status: 400 })
  }

  const { email, password } = parsed.data

  try {
    await connectMongo()
    const user = await User.findOne({ email: email.toLowerCase() }).lean()
    if (!user?.passwordHash) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const ok = await verifyPassword(password, user.passwordHash)
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const role = prismaRoleToRevival(user.role)
    const token = await signUserJwt(secret, String(user._id), role)
    const res = NextResponse.json({
      ok: true,
      user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        displayName: user.displayName,
        role,
      },
    })
    attachRevivalSessionCookie(res, token, 60 * 60 * 24 * 7)
    return res
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 })
  }
}
