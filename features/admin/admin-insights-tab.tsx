"use client"

import { useEffect, useState } from "react"
import { Download, RefreshCw, ShieldCheck } from "lucide-react"
import { dashboardFetch } from "@/api/dashboard-fetch"
import { categories, verifications } from "@/lib/data"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { formatPrice } from "@/lib/data"
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

type ActivityEntry = {
  id: string
  at: string
  actorRole: string
  action: string
  target: string
  severity: string
}

export function AdminInsightsTab() {
  const [from, setFrom] = useState("2026-02-01")
  const [to, setTo] = useState("2026-02-28")
  const [category, setCategory] = useState<string>("all")
  const [region, setRegion] = useState<string>("all")
  const [loading, setLoading] = useState(false)
  const [summary, setSummary] = useState<{
    revenue: number
    orderCount: number
    approvalRate: number
    salesByStatus: Record<string, number>
  } | null>(null)
  const [activity, setActivity] = useState<ActivityEntry[]>([])

  const load = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (from) params.set("from", from)
      if (to) params.set("to", to)
      if (category !== "all") params.set("category", category)
      if (region !== "all") params.set("region", region)

      const [a, b] = await Promise.all([
        dashboardFetch(`/api/analytics/summary?${params.toString()}`, "admin"),
        dashboardFetch("/api/admin/activity?limit=40", "admin"),
      ])
      if (!a.ok) {
        toast.error("Could not load analytics summary.")
        setSummary(null)
      } else {
        const aj = (await a.json().catch(() => ({}))) as { admin?: typeof summary }
        setSummary(aj.admin ?? null)
      }
      if (!b.ok) {
        toast.error("Could not load activity log.")
        setActivity([])
      } else {
        const bj = (await b.json().catch(() => ({}))) as { entries?: ActivityEntry[] }
        setActivity(Array.isArray(bj.entries) ? bj.entries : [])
      }
    } catch {
      toast.error("Something went wrong loading insights.")
      setSummary(null)
      setActivity([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial + manual refresh only
  }, [])

  const approvalBreakdown = [
    {
      name: "Approved",
      value: verifications.filter((v) => v.status === "approved").length,
    },
    {
      name: "Pending",
      value: verifications.filter((v) => v.status === "pending").length,
    },
    {
      name: "Rejected",
      value: verifications.filter((v) => v.status === "rejected").length,
    },
  ]

  const exportCsv = async (kind: string) => {
    const res = await dashboardFetch(`/api/export/dashboard?kind=${kind}`, "admin")
    if (!res.ok) {
      toast.error(res.status === 429 ? "Too many exports — try again shortly." : "Export failed.")
      return
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `revival-${kind}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-revival-deep-blue" />
              Filters & exports
            </CardTitle>
            <CardDescription>Slice platform KPIs — server-side analytics service + CSV.</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`mr-2 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="from">From</Label>
            <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="to">To</Label>
            <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.name}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Region</Label>
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger>
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All regions</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => void load()} disabled={loading}>
              Apply filters
            </Button>
            <Button size="sm" variant="outline" onClick={() => void exportCsv("orders")}>
              <Download className="mr-2 h-3.5 w-3.5" />
              Orders CSV
            </Button>
            <Button size="sm" variant="outline" onClick={() => void exportCsv("retailers")}>
              <Download className="mr-2 h-3.5 w-3.5" />
              Retailers CSV
            </Button>
            <Button size="sm" variant="outline" onClick={() => void exportCsv("verifications")}>
              <Download className="mr-2 h-3.5 w-3.5" />
              Verifications CSV
            </Button>
            <Button size="sm" variant="outline" onClick={() => void exportCsv("products")}>
              <Download className="mr-2 h-3.5 w-3.5" />
              Products CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Operational KPIs</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border bg-secondary/40 p-3">
              <p className="text-xs text-muted-foreground">Filtered revenue</p>
              <p className="text-xl font-bold">
                {summary ? formatPrice(summary.revenue) : "—"}
              </p>
            </div>
            <div className="rounded-lg border bg-secondary/40 p-3">
              <p className="text-xs text-muted-foreground">Orders in slice</p>
              <p className="text-xl font-bold">{summary?.orderCount ?? "—"}</p>
            </div>
            <div className="rounded-lg border bg-secondary/40 p-3">
              <p className="text-xs text-muted-foreground">Approval rate</p>
              <p className="text-xl font-bold">{summary?.approvalRate ?? "—"}%</p>
            </div>
          </CardContent>
          <CardContent>
            <ChartContainer config={{ value: { label: "Count" } }} className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={approvalBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis fontSize={12} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="value" fill="oklch(0.35 0.12 250)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Activity log</CardTitle>
            <CardDescription>Security & admin trail (in-memory dev store)</CardDescription>
          </CardHeader>
          <CardContent className="max-h-80 overflow-auto text-xs">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Target</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activity.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {new Date(row.at).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {row.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[140px] truncate">{row.target}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
