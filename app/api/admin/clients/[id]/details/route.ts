import { NextResponse } from "next/server"
import { jsonInternalError } from "@/lib/api/http"
import { requireRoles } from "@/lib/api/role"
import { getClientDetailsForAdmin } from "@/services/client-details-service"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

/**
 * GET /api/admin/clients/:id/details
 * Admin client drawer / CRM detail — was 404 before this route existed.
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const gate = await requireRoles(req, ["admin", "manager"])
    if (gate instanceof NextResponse) return gate

    const rl = rateLimit(clientKey(req, "admin-client-details"), 120, 60_000)
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }

    const { id } = await ctx.params
    if (!id?.trim()) {
      return NextResponse.json({ error: "Missing client id" }, { status: 400 })
    }

    const details = getClientDetailsForAdmin(id.trim())

    return NextResponse.json({
      success: true,
      data: details,
      details,
      client: details,
    })
  } catch {
    return jsonInternalError()
  }
}
