import { NextResponse } from "next/server"
import { resolveRetailerProfile } from "@/lib/api/retailer-scope"

export const runtime = "nodejs"

export async function GET(req: Request) {
  try {
    const scope = await resolveRetailerProfile(req)
    if (!scope) {
      return NextResponse.json({ error: "Retailer session required" }, { status: 401 })
    }
    return NextResponse.json({
      retailerProfileId: scope.profileId,
      businessName: scope.businessName,
    })
  } catch {
    return NextResponse.json({ error: "Failed to resolve retailer" }, { status: 500 })
  }
}
