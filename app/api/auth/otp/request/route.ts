import { NextResponse } from "next/server"
import { z } from "zod"
import { connectMongo } from "@/lib/db/connection"
import { OtpChallenge } from "@/lib/db/models"
import { rateLimit, clientKey } from "@/utils/rate-limit"
import { INDIA_PHONE_RE } from "@/utils/auth-input"

export const runtime = "nodejs"

const bodySchema = z.object({
  phone: z.string().min(10).max(15),
})

export async function POST(req: Request) {
  const rl = rateLimit(clientKey(req, "otp-req"), 20, 3600_000)
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many OTP requests" }, { status: 429 })
  }

  let json: unknown
  try {
    json = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid phone" }, { status: 400 })
  }

  const digits = parsed.data.phone.replace(/\D/g, "").slice(-10)
  if (!INDIA_PHONE_RE.test(digits)) {
    return NextResponse.json({ error: "Invalid Indian mobile number" }, { status: 400 })
  }

  const destination = `+91${digits}`
  const staticOtp = process.env.DEV_OTP_STATIC?.trim()
  const code =
    staticOtp && staticOtp.length === 6
      ? staticOtp
      : String(Math.floor(100000 + Math.random() * 900000))

  const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

  try {
    await connectMongo()
    await OtpChallenge.deleteMany({ destination })
    await OtpChallenge.create({
      destination,
      channel: "phone",
      code,
      expiresAt,
    })
  } catch {
    return NextResponse.json({ error: "Could not create OTP" }, { status: 500 })
  }

  if (process.env.NODE_ENV === "development") {
    console.info(`[Revival OTP] ${destination} code: ${code}`)
  }

  return NextResponse.json({
    ok: true,
    ...(process.env.NODE_ENV === "development"
      ? { devHint: `OTP for ${destination} logged to server console` }
      : {}),
  })
}
