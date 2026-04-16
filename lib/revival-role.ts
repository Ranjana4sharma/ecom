export type RevivalRole = "admin" | "retailer" | "manager" | "customer"

export type DbUserRole = "ADMIN" | "CUSTOMER" | "RETAILER" | "MANAGER"

export const ROLE_HEADER = "x-revival-role"

/** Map stored role (MongoDB / legacy Prisma-style) to API role. */
export function prismaRoleToRevival(r: DbUserRole | string): RevivalRole {
  const u = String(r).toUpperCase()
  const m: Record<string, RevivalRole> = {
    ADMIN: "admin",
    CUSTOMER: "customer",
    RETAILER: "retailer",
    MANAGER: "manager",
  }
  return m[u] ?? "customer"
}
