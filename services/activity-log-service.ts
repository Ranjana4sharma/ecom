export type ActivitySeverity = "info" | "warning" | "security"

export interface ActivityLogEntry {
  id: string
  at: string
  actorRole: string
  action: string
  target: string
  meta?: Record<string, string | number | boolean>
  severity: ActivitySeverity
}

const GLOBAL_KEY = "__revivalActivityLog" as const

function memory(): ActivityLogEntry[] {
  const g = globalThis as unknown as { [GLOBAL_KEY]?: ActivityLogEntry[] }
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = []
  }
  return g[GLOBAL_KEY]!
}

export function appendActivity(entry: Omit<ActivityLogEntry, "id" | "at"> & { id?: string }) {
  const list = memory()
  const row: ActivityLogEntry = {
    id: entry.id ?? `a-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    actorRole: entry.actorRole,
    action: entry.action,
    target: entry.target,
    meta: entry.meta,
    severity: entry.severity,
  }
  list.unshift(row)
  if (list.length > 500) list.length = 500
  return row
}

export function listActivity(limit = 100): ActivityLogEntry[] {
  return memory().slice(0, limit)
}
