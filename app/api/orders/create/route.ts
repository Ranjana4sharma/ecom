import { NextResponse } from "next/server"
import mongoose from "mongoose"
import { z } from "zod"
import { getSessionFromRequest } from "@/lib/auth/session-token"
import { connectMongo } from "@/lib/db/connection"
import { Order, Payment, Product } from "@/lib/db/models"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

const itemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
})

const bodySchema = z.object({
  items: z.array(itemSchema).min(1),
  paymentMethod: z.enum(["razorpay", "cod"]),
  shippingAddress: z.string().min(5).max(2000),
})

function deliveryFeeForSubtotal(sub: number): number {
  return sub > 499 ? 0 : 49
}

export async function POST(req: Request) {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }

  const sessionUser = await getSessionFromRequest(req, secret)
  if (!sessionUser || sessionUser.role !== "customer") {
    return NextResponse.json({ error: "Login as a customer to checkout" }, { status: 401 })
  }

  const rl = rateLimit(clientKey(req, "order-create"), 30, 60_000)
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
    return NextResponse.json({ error: "Invalid order payload" }, { status: 400 })
  }

  const { items, paymentMethod, shippingAddress } = parsed.data
  const packingDeadline = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
  const custId = sessionUser.sub

  try {
    await connectMongo()

    const lines: { productId: string; quantity: number; unitPrice: number }[] = []
    let subtotal = 0

    for (const it of items) {
      const product = await Product.findOne({
        _id: it.productId,
        verifyStatus: { $ne: "REJECTED" },
      }).lean()
      if (!product) {
        return NextResponse.json({ error: `Product not available: ${it.productId}` }, { status: 400 })
      }
      if (product.stock < it.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.title}` },
          { status: 400 }
        )
      }
      const unit = product.sellingPrice
      subtotal += unit * it.quantity
      lines.push({ productId: product._id as string, quantity: it.quantity, unitPrice: unit })
    }

    const deliveryFee = deliveryFeeForSubtotal(subtotal)
    const total = subtotal + deliveryFee

    const mongoSession = await mongoose.startSession()
    mongoSession.startTransaction()
    let orderId = ""
    try {
      const [order] = await Order.create(
        [
          {
            customerId: custId,
            status: paymentMethod === "cod" ? "CONFIRMED" : "PENDING",
            totalAmount: total,
            deliveryFee,
            shippingAddress,
            packingDeadline,
            items: lines.map((l) => ({
              productId: l.productId,
              quantity: l.quantity,
              unitPrice: l.unitPrice,
            })),
          },
        ],
        { session: mongoSession }
      )
      orderId = order._id

      for (const l of lines) {
        const upd = await Product.findOneAndUpdate(
          { _id: l.productId, stock: { $gte: l.quantity } },
          { $inc: { stock: -l.quantity } },
          { new: true, session: mongoSession }
        )
        if (!upd) {
          throw new Error("stock_race")
        }
      }

      if (paymentMethod === "cod") {
        await Payment.create(
          [
            {
              orderId: order._id,
              amount: total,
              currency: "INR",
              status: "cod_pending",
              method: "cod",
              provider: "cod",
            },
          ],
          { session: mongoSession }
        )
      }

      await mongoSession.commitTransaction()
    } catch (e) {
      await mongoSession.abortTransaction()
      throw e
    } finally {
      mongoSession.endSession()
    }

    if (paymentMethod === "cod") {
      return NextResponse.json({
        ok: true,
        orderId,
        paymentMethod: "cod",
      })
    }

    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Razorpay is not configured (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)" },
        { status: 503 }
      )
    }

    const Razorpay = (await import("razorpay")).default
    const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret })
    const amountPaise = Math.round(total * 100)
    if (amountPaise < 100) {
      return NextResponse.json({ error: "Order amount too small" }, { status: 400 })
    }

    const receipt = orderId.replace(/-/g, "").slice(0, 40)
    const rzOrder = await rzp.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt,
      notes: { revivalOrderId: orderId },
    })

    await Order.updateOne({ _id: orderId }, { razorpayOrderId: rzOrder.id })

    return NextResponse.json({
      ok: true,
      orderId,
      razorpayOrderId: rzOrder.id,
      amount: amountPaise,
      currency: "INR",
      keyId,
      paymentMethod: "razorpay",
    })
  } catch (e) {
    if (e instanceof Error && e.message === "stock_race") {
      return NextResponse.json({ error: "Stock changed — refresh and try again" }, { status: 409 })
    }
    console.error(e)
    return NextResponse.json({ error: "Could not create order" }, { status: 500 })
  }
}
