import { NextResponse } from "next/server"
import { z } from "zod"
import { connectMongo } from "@/lib/db/connection"
import { User, OtpChallenge } from "@/lib/db/models"
import { attachRevivalSessionCookie } from "@/lib/auth/cookie-response"
import { signUserJwt } from "@/lib/auth/session-token"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

const bodySchema = z.object({
  phone: z.string().min(10),
  code: z.string().regex(/^\d{6}$/),
  displayName: z.string().min(1).max(80).optional(),
})

export async function POST(req: Request) {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret || secret.length < 16) {
    return NextResponse.json({ error: "Server misconfigured (JWT_SECRET)" }, { status: 503 })
  }

  const rl = rateLimit(clientKey(req, "otp-verify"), 40, 60_000)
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
    return NextResponse.json({ error: "Invalid input" }, { status: 400 })
  }

  const digits = parsed.data.phone.replace(/\D/g, "").slice(-10)
  const destination = `+91${digits}`

  try {
    await connectMongo()
    const row = await OtpChallenge.findOne({
      destination,
      code: parsed.data.code,
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .lean()

    if (!row) {
      return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 401 })
    }

    await OtpChallenge.deleteMany({ destination })

    const name = parsed.data.displayName?.trim() || `Customer ${digits}`

    let user = await User.findOne({ phone: destination })
    if (!user) {
      user = await User.create({
        phone: destination,
        displayName: name,
        role: "CUSTOMER",
      })
    }

    const token = await signUserJwt(secret, String(user._id), "customer")
    const res = NextResponse.json({
      ok: true,
      user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        displayName: user.displayName,
        role: "customer",
      },
    })
    attachRevivalSessionCookie(res, token, 60 * 60 * 24 * 7)
    return res
  } catch {
    return NextResponse.json({ error: "Verification failed" }, { status: 500 })
  }
}
