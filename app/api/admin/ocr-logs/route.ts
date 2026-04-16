import { NextResponse } from "next/server"
import { jsonInternalError } from "@/lib/api/http"
import { requireRoles } from "@/lib/api/role"
import { listOcrLogs } from "@/services/ocr-log-service"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

export async function GET(req: Request) {
  try {
    const gate = await requireRoles(req, ["admin"])
    if (gate instanceof NextResponse) return gate

    const rl = rateLimit(clientKey(req, "admin-ocr-logs"), 120, 60_000)
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }

    const { searchParams } = new URL(req.url)
    const limit = Math.min(200, Number(searchParams.get("limit") || "100") || 100)
    return NextResponse.json({ entries: listOcrLogs(limit) })
  } catch {
    return jsonInternalError()
  }
}
