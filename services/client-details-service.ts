import { retailers } from "@/lib/data"

/** Resolve admin “client” detail — extend with DB lookup when you wire Mongo/postgres */
export function getClientDetailsForAdmin(clientId: string) {
  const retailer = retailers.find((r) => r.id === clientId)
  if (retailer) {
    return {
      id: retailer.id,
      kind: "retailer" as const,
      displayName: retailer.shopName,
      ownerName: retailer.name,
      email: retailer.email,
      phone: retailer.phone,
      city: retailer.city,
      pincode: retailer.pincode,
      gstNumber: retailer.gstNumber ?? null,
      verified: retailer.verified,
      trustScore: retailer.trustScore,
      totalProducts: retailer.totalProducts,
      totalSales: retailer.totalSales,
      joinedAt: retailer.joinedAt,
    }
  }

  return {
    id: clientId,
    kind: "client" as const,
    displayName: `Client ${clientId.slice(-6)}`,
    ownerName: null as string | null,
    email: null as string | null,
    phone: null as string | null,
    city: null as string | null,
    pincode: null as string | null,
    gstNumber: null as string | null,
    verified: false,
    trustScore: null as number | null,
    totalProducts: null as number | null,
    totalSales: null as number | null,
    joinedAt: null as string | null,
    note: "Profile not found in local catalog — load from your database when wired.",
  }
}
