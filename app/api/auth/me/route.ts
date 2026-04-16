import { NextResponse } from "next/server"
import { getSessionFromRequest } from "@/lib/auth/session-token"
import { connectMongo } from "@/lib/db/connection"
import { User } from "@/lib/db/models"
import { prismaRoleToRevival } from "@/lib/revival-role"

export const runtime = "nodejs"

export async function GET(req: Request) {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret) {
    return NextResponse.json({ user: null })
  }
  const session = await getSessionFromRequest(req, secret)
  if (!session) {
    return NextResponse.json({ user: null })
  }

  try {
    await connectMongo()
    const user = await User.findOne({ _id: session.sub }).select("email phone displayName role").lean()
    if (!user) {
      return NextResponse.json({ user: null })
    }
    return NextResponse.json({
      user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        displayName: user.displayName,
        role: prismaRoleToRevival(user.role),
      },
    })
  } catch {
    return NextResponse.json({ user: null })
  }
}
