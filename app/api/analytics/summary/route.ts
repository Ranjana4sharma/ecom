import { NextResponse } from "next/server"
import { jsonInternalError } from "@/lib/api/http"
import { requireRoles } from "@/lib/api/role"
import { computeAdminAnalytics, computeRetailerAnalytics } from "@/services/analytics-service"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

export async function GET(req: Request) {
  try {
    const rl = rateLimit(clientKey(req, "analytics"), 120, 60_000)
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }

    const gate = await requireRoles(req, ["admin", "retailer", "manager"])
    if (gate instanceof NextResponse) return gate

    const { searchParams } = new URL(req.url)
    const from = searchParams.get("from") ?? undefined
    const to = searchParams.get("to") ?? undefined
    const category = searchParams.get("category") ?? undefined
    const region = searchParams.get("region") ?? undefined

    if (gate === "admin" || gate === "manager") {
      return NextResponse.json({
        role: gate,
        admin: computeAdminAnalytics({ from, to, category, region }),
      })
    }

    const retailerId = searchParams.get("retailerId") ?? ""
    return NextResponse.json({
      role: "retailer",
      retailer: computeRetailerAnalytics(retailerId, { from, to, category }),
    })
  } catch {
    return jsonInternalError()
  }
}
