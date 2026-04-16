import { NextResponse } from "next/server"
import { z } from "zod"
import { hashPassword } from "@/lib/auth/password"
import { attachRevivalSessionCookie } from "@/lib/auth/cookie-response"
import { signUserJwt } from "@/lib/auth/session-token"
import { connectMongo } from "@/lib/db/connection"
import { User } from "@/lib/db/models"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

const bodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(1).max(80),
  phone: z.string().optional(),
})

export async function POST(req: Request) {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret || secret.length < 16) {
    return NextResponse.json({ error: "Server misconfigured (JWT_SECRET)" }, { status: 503 })
  }

  const rl = rateLimit(clientKey(req, "auth-register"), 10, 3600_000)
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many attempts" }, { status: 429 })
  }

  let json: unknown
  try {
    json = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 })
  }

  const { email, password, displayName, phone } = parsed.data
  const phoneNorm =
    phone && phone.replace(/\D/g, "").length >= 10
      ? `+91${phone.replace(/\D/g, "").slice(-10)}`
      : undefined

  try {
    await connectMongo()
    const exists = await User.findOne({ email: email.toLowerCase() })
    if (exists) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 })
    }
    if (phoneNorm) {
      const pTaken = await User.findOne({ phone: phoneNorm })
      if (pTaken) {
        return NextResponse.json({ error: "Phone already registered" }, { status: 409 })
      }
    }

    const user = await User.create({
      email: email.toLowerCase(),
      phone: phoneNorm,
      displayName,
      passwordHash: await hashPassword(password),
      role: "CUSTOMER",
    })

    const token = await signUserJwt(secret, String(user._id), "customer")
    const res = NextResponse.json({
      ok: true,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        role: "customer",
      },
    })
    attachRevivalSessionCookie(res, token, 60 * 60 * 24 * 7)
    return res
  } catch {
    return NextResponse.json({ error: "Registration failed" }, { status: 500 })
  }
}
