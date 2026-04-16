import { NextResponse } from "next/server"

/** Consistent 500 payload for route handlers — keeps `{ error: string }` shape */
export function jsonInternalError() {
  return NextResponse.json({ error: "Internal server error" }, { status: 500 })
}
