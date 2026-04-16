import { NextResponse } from "next/server"
import { z } from "zod"
import { createHmac } from "node:crypto"
import mongoose from "mongoose"
import { getSessionFromRequest } from "@/lib/auth/session-token"
import { connectMongo } from "@/lib/db/connection"
import { Order, Payment } from "@/lib/db/models"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

const bodySchema = z.object({
  revivalOrderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
})

export async function POST(req: Request) {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }

  const sessionUser = await getSessionFromRequest(req, secret)
  if (!sessionUser || sessionUser.role !== "customer") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keySecret) {
    return NextResponse.json({ error: "Razorpay not configured" }, { status: 503 })
  }

  const rl = rateLimit(clientKey(req, "rzp-verify"), 60, 60_000)
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 })
  }

  let json: unknown
  try {
    json = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
  }

  const { revivalOrderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data

  const body = `${razorpayOrderId}|${razorpayPaymentId}`
  const expected = createHmac("sha256", keySecret).update(body).digest("hex")

  if (expected !== razorpaySignature) {
    return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 })
  }

  try {
    await connectMongo()
    const order = await Order.findOne({
      _id: revivalOrderId,
      customerId: sessionUser.sub,
      razorpayOrderId,
    }).lean()

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    if (order.status !== "PENDING") {
      return NextResponse.json({ ok: true, alreadyConfirmed: true })
    }

    const dup = await Payment.findOne({ providerPaymentId: razorpayPaymentId }).lean()
    if (dup) {
      return NextResponse.json({ ok: true, duplicate: true })
    }

    const mongoSession = await mongoose.startSession()
    mongoSession.startTransaction()
    try {
      await Payment.create(
        [
          {
            orderId: order._id,
            providerPaymentId: razorpayPaymentId,
            providerOrderId: razorpayOrderId,
            amount: order.totalAmount,
            currency: "INR",
            status: "captured",
            method: "razorpay",
            provider: "razorpay",
          },
        ],
        { session: mongoSession }
      )
      await Order.updateOne({ _id: order._id }, { status: "CONFIRMED" }).session(mongoSession)
      await mongoSession.commitTransaction()
    } catch (e) {
      await mongoSession.abortTransaction()
      throw e
    } finally {
      mongoSession.endSession()
    }

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: "Could not record payment" }, { status: 500 })
  }
}
