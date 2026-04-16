import { connectMongo } from "@/lib/db/connection"
import { RetailerProfile, User } from "@/lib/db/models"
import { getSessionFromRequest } from "@/lib/auth/session-token"
import { getRequestRole } from "@/lib/api/role"

function hostIsLoopback(req: Request): boolean {
  const raw = (
    req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    req.headers.get("host") ||
    ""
  ).toLowerCase()
  return (
    raw.startsWith("localhost:") ||
    raw.startsWith("127.0.0.1:") ||
    raw === "localhost" ||
    raw === "127.0.0.1"
  )
}

function devCatalogBypass(req: Request): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.REVIVAL_ADMIN_DEV_BYPASS !== "0" &&
    hostIsLoopback(req)
  )
}

/** Same rules as retailer product APIs: JWT retailer session, else localhost dev seed profile. */
export async function resolveRetailerProfileId(req: Request): Promise<string | null> {
  await connectMongo()
  const secret = process.env.JWT_SECRET?.trim()
  const role = await getRequestRole(req)

  if (role === "retailer" && secret) {
    const session = await getSessionFromRequest(req, secret)
    if (session) {
      const profile = await RetailerProfile.findOne({ userId: session.sub }).lean()
      if (profile?._id) return String(profile._id)
    }
  }

  if (devCatalogBypass(req)) {
    const user = await User.findOne({ email: "retailer@revival.local" }).lean()
    const profile = user
      ? await RetailerProfile.findOne({ userId: user._id }).lean()
      : await RetailerProfile.findOne().lean()
    if (profile?._id) return String(profile._id)
  }

  return null
}

export async function resolveRetailerProfile(
  req: Request
): Promise<{ profileId: string; businessName: string } | null> {
  const id = await resolveRetailerProfileId(req)
  if (!id) return null
  const profile = await RetailerProfile.findOne({ _id: id }).select("businessName").lean()
  return {
    profileId: id,
    businessName: typeof profile?.businessName === "string" ? profile.businessName : "Retailer",
  }
}
