/**
 * `/admin` is protected by `middleware.ts` (JWT + role `admin`). No extra env flag —
 * if you deploy publicly, keep `JWT_SECRET` strong and use admin-only accounts in MongoDB.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children
}
