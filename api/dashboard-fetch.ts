import { ROLE_HEADER, type RevivalRole } from "@/lib/api/role"

/** Attach demo RBAC header for dashboard → API calls */
export async function dashboardFetch(
  input: string,
  role: RevivalRole,
  init?: RequestInit
): Promise<Response> {
  const headers = new Headers(init?.headers)
  headers.set(ROLE_HEADER, role)
  return fetch(input, { ...init, headers })
}
