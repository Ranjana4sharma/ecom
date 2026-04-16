import { NextResponse } from "next/server"
import { jsonInternalError } from "@/lib/api/http"
import { requireRoles } from "@/lib/api/role"
import { listActivity, appendActivity } from "@/services/activity-log-service"
import { rateLimit, clientKey } from "@/utils/rate-limit"

export const runtime = "nodejs"

export async function GET(req: Request) {
  try {
    const gate = await requireRoles(req, ["admin"])
    if (gate instanceof NextResponse) return gate

    const rl = rateLimit(clientKey(req, "admin-activity-read"), 200, 60_000)
    if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 })

    const { searchParams } = new URL(req.url)
    const limit = Math.min(200, Number(searchParams.get("limit") || "80") || 80)
    return NextResponse.json({ entries: listActivity(limit) })
  } catch {
    return jsonInternalError()
  }
}

export async function POST(req: Request) {
  try {
    const gate = await requireRoles(req, ["admin"])
    if (gate instanceof NextResponse) return gate

    const rl = rateLimit(clientKey(req, "admin-activity-write"), 60, 60_000)
    if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 })

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
    }
    const b = body as {
      action?: string
      target?: string
      severity?: "info" | "warning" | "security"
      meta?: Record<string, string | number | boolean>
    }
    if (!b.action || !b.target) {
      return NextResponse.json({ error: "action and target required" }, { status: 400 })
    }

    const row = appendActivity({
      actorRole: "admin",
      action: b.action,
      target: b.target,
      severity: b.severity ?? "info",
      meta: b.meta,
    })
    return NextResponse.json({ entry: row })
  } catch {
    return jsonInternalError()
  }
}
