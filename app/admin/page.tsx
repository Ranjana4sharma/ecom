"use client"

import { Suspense, useState, useMemo, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  Package,
  ShieldCheck,
  AlertTriangle,
  BarChart3,
  Settings,
  TrendingUp,
  IndianRupee,
  Store,
  MapPin,
  UserCheck,
  UserX,
  Eye,
  Ban,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Trash2,
} from "lucide-react"
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts"
import { DashboardShell } from "@/components/revival/dashboard-shell"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { orders, verifications, formatPrice, categories, type Product, type Retailer } from "@/lib/data"
import { appendAdminProduct, removeAdminProductById } from "@/lib/admin-products-storage"
import { appendAdminRetailer, removeAdminRetailerById } from "@/lib/admin-retailers-storage"
import { useCatalogProducts, CATALOG_API_REFRESH_EVENT } from "@/hooks/use-catalog-products"
import { dashboardFetch } from "@/api/dashboard-fetch"
import { useRetailersCatalog } from "@/hooks/use-retailers-catalog"
import { toast } from "sonner"
import { AdminInsightsTab } from "@/features/admin/admin-insights-tab"
import { AdminSettingsTab } from "@/features/admin/admin-settings-tab"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

const ADMIN_TAB_IDS = [
  "overview",
  "retailers",
  "products",
  "verifications",
  "managers",
  "orders",
  "fraud",
  "insights",
  "settings",
] as const

const navItems = [
  { label: "Dashboard", href: "/admin?tab=overview", icon: LayoutDashboard },
  { label: "Retailers", href: "/admin?tab=retailers", icon: Users },
  { label: "Products", href: "/admin?tab=products", icon: Package },
  { label: "Verifications", href: "/admin?tab=verifications", icon: ShieldCheck },
  { label: "Fraud Center", href: "/admin?tab=fraud", icon: AlertTriangle },
  { label: "Analytics", href: "/admin?tab=insights", icon: BarChart3 },
  { label: "Settings", href: "/admin?tab=settings", icon: Settings },
]

// Chart / manager lists: populate from your API or admin actions — no bundled demo rows
const revenueData: { month: string; revenue: number; orders: number }[] = []
const categoryData: { name: string; value: number; fill: string }[] = []
const cityData: { city: string; retailers: number; sales: number }[] = []
const platformManagers: {
  id: string
  name: string
  area: string
  retailers: number
  approvals: number
  rejections: number
  status: string
}[] = []

function AdminDashboardReady() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const catalog = useCatalogProducts()
  const retailersMerged = useRetailersCatalog()
  const activeTab = useMemo(() => {
    const q = searchParams.get("tab") ?? "overview"
    return (ADMIN_TAB_IDS as readonly string[]).includes(q) ? q : "overview"
  }, [searchParams])

  const setAdminTab = (value: string) => {
    router.push(`/admin?tab=${encodeURIComponent(value)}`, { scroll: false })
  }

  const [addProductOpen, setAddProductOpen] = useState(false)
  const [adminDeleteTarget, setAdminDeleteTarget] = useState<{ id: string; name: string } | null>(
    null
  )
  const [addForm, setAddForm] = useState({
    name: "",
    description: "",
    category: categories[0]?.name ?? "Electronics",
    city: "Mumbai",
    mrp: "",
    sellingPrice: "",
    purchasePrice: "",
    stock: "",
    imageUrl: "",
    retailerId: "",
  })

  const [addRetailerOpen, setAddRetailerOpen] = useState(false)
  const [retailerForm, setRetailerForm] = useState({
    name: "",
    shopName: "",
    city: "",
    pincode: "",
    phone: "",
    email: "",
    gstNumber: "",
    trustScore: "85",
    totalProducts: "0",
    totalSales: "0",
    verified: true,
  })
  const [retailerDeleteTarget, setRetailerDeleteTarget] = useState<{ id: string; label: string } | null>(
    null
  )

  const [selectedRetailer, setSelectedRetailer] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<{
    type: "ban" | "verify" | "suspend"
    targetName: string
    targetId: string
  } | null>(null)

  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0)
  const totalProducts = catalog.length
  const totalRetailers = retailersMerged.length

  useEffect(() => {
    setAddForm((f) => {
      if (f.retailerId && retailersMerged.some((r) => r.id === f.retailerId)) return f
      return { ...f, retailerId: retailersMerged[0]?.id ?? "" }
    })
  }, [retailersMerged])
  const pendingVerifications = verifications.filter((v) => v.status === "pending").length
  const highFraudAlerts = verifications.filter((v) => v.fraudScore > 50).length

  const handleAction = () => {
    if (!confirmAction) return
    const action = confirmAction.type === "ban" ? "banned" : confirmAction.type === "verify" ? "verified" : "suspended"
    toast.success(`${confirmAction.targetName} has been ${action}.`)
    setConfirmAction(null)
  }

  const handleAdminAddProduct = async () => {
    const r = retailersMerged.find((x) => x.id === addForm.retailerId)
    if (!addForm.name.trim()) {
      toast.error("Product name required.")
      return
    }
    if (!r) {
      toast.error("Add a retailer in the Retailers tab first, then pick them when adding a product.")
      return
    }
    const mrp = Number(addForm.mrp)
    const sp = Number(addForm.sellingPrice)
    const stock = Math.max(0, Math.floor(Number(addForm.stock) || 0))
    if (!(mrp > 0) || !(sp > 0)) {
      toast.error("Valid MRP and selling price required.")
      return
    }
    if (sp > mrp) {
      toast.error("Selling price should not exceed MRP.")
      return
    }
    let pp = Number(addForm.purchasePrice)
    if (!Number.isFinite(pp) || pp <= 0) pp = Math.round(sp * 0.65)
    const discount = Math.max(0, Math.min(99, Math.round((1 - sp / mrp) * 100)))
    const nowId = `adm-${Date.now()}`
    const product: Product = {
      id: nowId,
      name: addForm.name.trim(),
      description: (addForm.description.trim() || addForm.name.trim()).slice(0, 2000),
      category: addForm.category,
      mrp,
      sellingPrice: sp,
      purchasePrice: pp,
      discount,
      rating: 0,
      reviews: 0,
      image:
        addForm.imageUrl.trim() ||
        `https://picsum.photos/seed/revival-${encodeURIComponent(nowId)}/800/800`,
      retailer: r.shopName,
      retailerId: r.id,
      city: addForm.city.trim() || r.city,
      verified: true,
      stock,
      badge: "Admin listing",
      createdAt: new Date().toISOString().slice(0, 10),
      listingSource: "admin",
      sourceLabel: "Admin — localStorage (offline fallback)",
    }

    const resetForm = () =>
      setAddForm({
        name: "",
        description: "",
        category: categories[0]?.name ?? "Electronics",
        city: "Mumbai",
        mrp: "",
        sellingPrice: "",
        purchasePrice: "",
        stock: "",
        imageUrl: "",
        retailerId: retailersMerged[0]?.id ?? "",
      })

    try {
      const res = await dashboardFetch("/api/admin/products", "admin", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: product.name,
          description: product.description,
          category: product.category,
          city: product.city,
          mrp: product.mrp,
          sellingPrice: product.sellingPrice,
          purchasePrice: product.purchasePrice,
          stock: product.stock,
          imageUrl: addForm.imageUrl.trim(),
          retailerId: product.retailerId,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (res.ok) {
        setAddProductOpen(false)
        resetForm()
        window.dispatchEvent(new Event(CATALOG_API_REFRESH_EVENT))
        toast.success("Product live — website par sab users ko dikhega (MongoDB).")
        return
      }
      if (res.status === 403 || res.status === 401) {
        toast.error(typeof data.error === "string" ? data.error : "Admin API access denied.")
        return
      }
    } catch {
      /* fall through to localStorage */
    }

    appendAdminProduct({
      ...product,
      sourceLabel:
        "Mongo save fail — sirf is browser ke localStorage mein; DB / retailer ID check karein.",
    })
    setAddProductOpen(false)
    resetForm()
    toast.success("Product is browser-only save — poori site ke liye Mongo + valid retailer ID chahiye.")
  }

  const handleAdminAddRetailer = () => {
    if (!retailerForm.name.trim() || !retailerForm.shopName.trim()) {
      toast.error("Owner name aur shop name zaroori hain.")
      return
    }
    const trust = Math.min(100, Math.max(0, Math.floor(Number(retailerForm.trustScore) || 0)))
    const tp = Math.max(0, Math.floor(Number(retailerForm.totalProducts) || 0))
    const ts = Math.max(0, Math.floor(Number(retailerForm.totalSales) || 0))
    const id = `ret-${Date.now()}`
    const row: Retailer = {
      id,
      name: retailerForm.name.trim(),
      shopName: retailerForm.shopName.trim(),
      city: retailerForm.city.trim() || "—",
      pincode: retailerForm.pincode.trim() || "000000",
      gstNumber: retailerForm.gstNumber.trim() || undefined,
      verified: retailerForm.verified,
      trustScore: trust,
      totalProducts: tp,
      totalSales: ts,
      joinedAt: new Date().toISOString().slice(0, 10),
      phone: retailerForm.phone.trim() || "—",
      email: retailerForm.email.trim() || "—",
      listingSource: "admin",
      sourceLabel: "Admin — localStorage (demo)",
    }
    appendAdminRetailer(row)
    setAddRetailerOpen(false)
    setRetailerForm({
      name: "",
      shopName: "",
      city: "",
      pincode: "",
      phone: "",
      email: "",
      gstNumber: "",
      trustScore: "85",
      totalProducts: "0",
      totalSales: "0",
      verified: true,
    })
    toast.success("Retailer / user add ho gaya.")
  }

  const confirmRetailerDelete = () => {
    if (!retailerDeleteTarget) return
    const { id, label } = retailerDeleteTarget
    const ok = removeAdminRetailerById(id)
    setRetailerDeleteTarget(null)
    if (ok) toast.success(`"${label}" hata diya.`)
    else toast.error("Ye row delete nahi ho sakti.")
  }

  const confirmAdminDelete = () => {
    if (!adminDeleteTarget) return
    const { id, name } = adminDeleteTarget
    const ok = removeAdminProductById(id)
    setAdminDeleteTarget(null)
    if (ok) {
      toast.success(`"${name}" hata diya — localStorage se remove.`)
    } else {
      toast.error("Ye listing delete nahi ho sakti (seed catalog ya ID mismatch).")
    }
  }

  return (
    <DashboardShell title="Super Admin Panel" role="admin" navItems={navItems}>
      <AlertDialog
        open={!!adminDeleteTarget}
        onOpenChange={(open) => {
          if (!open) setAdminDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Admin listing delete?</AlertDialogTitle>
            <AlertDialogDescription>
              {adminDeleteTarget ? (
                <>
                  <span className="font-medium text-foreground">{adminDeleteTarget.name}</span> hamesha ke
                  liye is browser ke localStorage se hat jayegi. Bundled catalog ab khali hai — sirf admin
                  listings delete ho sakti hain.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault()
                confirmAdminDelete()
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!retailerDeleteTarget}
        onOpenChange={(open) => {
          if (!open) setRetailerDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retailer / user delete?</AlertDialogTitle>
            <AlertDialogDescription>
              {retailerDeleteTarget ? (
                <>
                  <span className="font-medium text-foreground">{retailerDeleteTarget.label}</span> localStorage
                  se hamesha ke liye hat jayega. Agar is ID par products link hain, unhe alag se manage karein.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault()
                confirmRetailerDelete()
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Platform Overview</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Monitor all platform activity, users, and analytics
            </p>
          </div>
          <Badge className="bg-revival-deep-blue text-primary-foreground">
            <ShieldCheck className="mr-1 h-3 w-3" />
            Super Admin
          </Badge>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          {
            label: "Total Revenue",
            value: formatPrice(totalRevenue),
            change: "—",
            icon: IndianRupee,
            color: "bg-revival-badge-green/10 text-revival-badge-green",
          },
          {
            label: "Active Products",
            value: totalProducts.toLocaleString(),
            change: "—",
            icon: Package,
            color: "bg-revival-deep-blue/10 text-revival-deep-blue",
          },
          {
            label: "Retailers",
            value: totalRetailers.toLocaleString(),
            change: "—",
            icon: Store,
            color: "bg-revival-orange/10 text-revival-orange",
          },
          {
            label: "Pending Reviews",
            value: pendingVerifications.toString(),
            change: "—",
            icon: Clock,
            color: "bg-revival-orange/10 text-revival-orange",
          },
          {
            label: "Fraud Alerts",
            value: highFraudAlerts.toString(),
            change: "—",
            icon: AlertTriangle,
            color: "bg-revival-badge-red/10 text-revival-badge-red",
          },
        ].map((kpi, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${kpi.color.split(" ")[0]}`}>
                  <kpi.icon className={`h-4 w-4 ${kpi.color.split(" ")[1]}`} />
                </div>
                <span className="text-xs font-medium text-muted-foreground">{kpi.change}</span>
              </div>
              <p className="mt-3 text-xl font-bold text-foreground">{kpi.value}</p>
              <p className="text-xs text-muted-foreground">{kpi.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs sync with sidebar via ?tab= so clicks navigate and switch section */}
      <Tabs value={activeTab} onValueChange={setAdminTab} className="space-y-6">
        <TabsList className="h-auto min-h-10 flex-wrap justify-start gap-1 bg-secondary p-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="retailers">Retailers</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="verifications">Verifications</TabsTrigger>
          <TabsTrigger value="managers">Managers</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="fraud">Fraud Center</TabsTrigger>
          <TabsTrigger value="insights">Insights &amp; Logs</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Revenue Chart */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-revival-orange" />
                  Revenue & Orders Trend
                </CardTitle>
                <CardDescription>Last 6 months performance</CardDescription>
              </CardHeader>
              <CardContent>
                {revenueData.length === 0 ? (
                  <p className="flex h-[300px] items-center justify-center text-center text-sm text-muted-foreground">
                    No revenue trend yet. Data appears when orders are recorded.
                  </p>
                ) : (
                  <ChartContainer
                    config={{
                      revenue: { label: "Revenue", color: "#1a3a5c" },
                      orders: { label: "Orders", color: "#e87c3e" },
                    }}
                    className="h-[300px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={revenueData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="revenue" fill="#1a3a5c" radius={[4, 4, 0, 0]} name="Revenue" />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>

            {/* Category Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Category Distribution</CardTitle>
                <CardDescription>Products by category</CardDescription>
              </CardHeader>
              <CardContent>
                {categoryData.length === 0 ? (
                  <p className="flex h-[200px] items-center justify-center text-center text-sm text-muted-foreground">
                    No category mix yet. Listings drive this breakdown.
                  </p>
                ) : (
                  <>
                    <ChartContainer
                      config={{
                        value: { label: "Percentage" },
                      }}
                      className="h-[200px]"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={categoryData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            dataKey="value"
                            nameKey="name"
                          >
                            {categoryData.map((entry, index) => (
                              <Cell key={index} fill={entry.fill} />
                            ))}
                          </Pie>
                          <ChartTooltip content={<ChartTooltipContent />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                    <div className="mt-4 space-y-2">
                      {categoryData.map((cat) => (
                        <div key={cat.name} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cat.fill }} />
                            <span className="text-muted-foreground">{cat.name}</span>
                          </div>
                          <span className="font-medium text-foreground">{cat.value}%</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* City Performance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-revival-deep-blue" />
                Top Cities by Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {cityData.length === 0 ? (
                <p className="flex h-[250px] items-center justify-center text-center text-sm text-muted-foreground">
                  No regional performance data yet.
                </p>
              ) : (
                <ChartContainer
                  config={{
                    sales: { label: "Sales", color: "#e87c3e" },
                    retailers: { label: "Retailers", color: "#1a3a5c" },
                  }}
                  className="h-[250px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={cityData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="city" fontSize={12} />
                      <YAxis fontSize={12} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Line type="monotone" dataKey="sales" stroke="#e87c3e" strokeWidth={2} dot={{ r: 4, fill: "#e87c3e" }} name="Sales" />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* RETAILERS TAB — seller accounts on the marketplace */}
        <TabsContent value="retailers" className="space-y-6">
          <Dialog open={addRetailerOpen} onOpenChange={setAddRetailerOpen}>
            <Card>
              <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Store className="h-5 w-5 text-revival-deep-blue" />
                    Retailers
                  </CardTitle>
                  <CardDescription className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                    <span className="font-medium text-foreground">What this is:</span> each row is a{" "}
                    <strong>seller / shop</strong> on your platform (owner name, shop name, city, trust metrics).
                    Products you add in the Products tab are <strong>linked to one of these retailers</strong>.
                    There is no sample data in code — the starter list in{" "}
                    <span className="font-mono">lib/data.ts</span> is empty. Use{" "}
                    <span className="font-medium text-foreground">Add retailer</span> to create records; they are
                    stored in this browser under{" "}
                    <span className="font-mono">localStorage · revival-admin-retailers</span> until you plug in a
                    database.
                  </CardDescription>
                </div>
                <Button
                  className="shrink-0 bg-revival-deep-blue text-primary-foreground hover:bg-revival-deep-blue/90"
                  onClick={() => setAddRetailerOpen(true)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add retailer
                </Button>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Source</TableHead>
                        <TableHead className="font-mono text-xs">ID</TableHead>
                        <TableHead>Shop Name</TableHead>
                        <TableHead>Owner</TableHead>
                        <TableHead>City</TableHead>
                        <TableHead>Trust Score</TableHead>
                        <TableHead>Products</TableHead>
                        <TableHead>Sales</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {retailersMerged.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={10} className="py-10 text-center text-sm text-muted-foreground">
                            No retailers yet. Click <span className="font-medium text-foreground">Add retailer</span>{" "}
                            to add your first seller, then attach products to them from the Products tab.
                          </TableCell>
                        </TableRow>
                      ) : (
                        retailersMerged.map((r) => (
                          <TableRow key={r.id}>
                            <TableCell className="max-w-[100px]">
                              <Badge
                                variant={r.listingSource === "admin" ? "default" : "secondary"}
                                className="text-[10px]"
                              >
                                {r.listingSource === "admin" ? "Added here" : "From code"}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs">{r.id}</TableCell>
                            <TableCell className="font-medium">{r.shopName}</TableCell>
                            <TableCell>{r.name}</TableCell>
                            <TableCell>
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-muted-foreground" />
                                {r.city}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="h-2 w-16 overflow-hidden rounded-full bg-secondary">
                                  <div
                                    className={`h-full rounded-full ${r.trustScore >= 90 ? "bg-revival-badge-green" : r.trustScore >= 70 ? "bg-revival-orange" : "bg-revival-badge-red"}`}
                                    style={{ width: `${r.trustScore}%` }}
                                  />
                                </div>
                                <span className="text-sm font-medium">{r.trustScore}%</span>
                              </div>
                            </TableCell>
                            <TableCell>{r.totalProducts}</TableCell>
                            <TableCell>{r.totalSales.toLocaleString()}</TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={
                                  r.verified
                                    ? "border-revival-badge-green text-revival-badge-green"
                                    : "border-revival-orange text-revival-orange"
                                }
                              >
                                {r.verified ? "Verified" : "Pending"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setSelectedRetailer(r.id)}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span className="sr-only">View</span>
                                </Button>
                                {!r.verified && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-revival-badge-green hover:text-revival-badge-green"
                                    onClick={() =>
                                      setConfirmAction({
                                        type: "verify",
                                        targetName: r.shopName,
                                        targetId: r.id,
                                      })
                                    }
                                  >
                                    <UserCheck className="h-3.5 w-3.5" />
                                    <span className="sr-only">Verify</span>
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-revival-badge-red hover:text-revival-badge-red"
                                  onClick={() =>
                                    setConfirmAction({ type: "ban", targetName: r.shopName, targetId: r.id })
                                  }
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                  <span className="sr-only">Ban</span>
                                </Button>
                                {r.listingSource === "admin" ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="text-destructive hover:bg-destructive/10"
                                    title="Delete"
                                    onClick={() =>
                                      setRetailerDeleteTarget({
                                        id: r.id,
                                        label: `${r.shopName} (${r.name})`,
                                      })
                                    }
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                ) : null}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add retailer / user</DialogTitle>
                <DialogDescription>Ye entry localStorage mein save hogi (demo).</DialogDescription>
              </DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="space-y-2">
                  <Label htmlFor="ret-shop">Shop name</Label>
                  <Input
                    id="ret-shop"
                    value={retailerForm.shopName}
                    onChange={(e) => setRetailerForm((f) => ({ ...f, shopName: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ret-owner">Owner name</Label>
                  <Input
                    id="ret-owner"
                    value={retailerForm.name}
                    onChange={(e) => setRetailerForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="ret-city">City</Label>
                    <Input
                      id="ret-city"
                      value={retailerForm.city}
                      onChange={(e) => setRetailerForm((f) => ({ ...f, city: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ret-pin">Pincode</Label>
                    <Input
                      id="ret-pin"
                      value={retailerForm.pincode}
                      onChange={(e) => setRetailerForm((f) => ({ ...f, pincode: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="ret-phone">Phone</Label>
                    <Input
                      id="ret-phone"
                      value={retailerForm.phone}
                      onChange={(e) => setRetailerForm((f) => ({ ...f, phone: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ret-email">Email</Label>
                    <Input
                      id="ret-email"
                      type="email"
                      value={retailerForm.email}
                      onChange={(e) => setRetailerForm((f) => ({ ...f, email: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ret-gst">GST (optional)</Label>
                  <Input
                    id="ret-gst"
                    value={retailerForm.gstNumber}
                    onChange={(e) => setRetailerForm((f) => ({ ...f, gstNumber: e.target.value }))}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="ret-trust">Trust %</Label>
                    <Input
                      id="ret-trust"
                      type="number"
                      min={0}
                      max={100}
                      value={retailerForm.trustScore}
                      onChange={(e) => setRetailerForm((f) => ({ ...f, trustScore: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ret-tp">Products #</Label>
                    <Input
                      id="ret-tp"
                      type="number"
                      min={0}
                      value={retailerForm.totalProducts}
                      onChange={(e) => setRetailerForm((f) => ({ ...f, totalProducts: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ret-ts">Sales #</Label>
                    <Input
                      id="ret-ts"
                      type="number"
                      min={0}
                      value={retailerForm.totalSales}
                      onChange={(e) => setRetailerForm((f) => ({ ...f, totalSales: e.target.value }))}
                    />
                  </div>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="rounded border-input"
                    checked={retailerForm.verified}
                    onChange={(e) => setRetailerForm((f) => ({ ...f, verified: e.target.checked }))}
                  />
                  Verified
                </label>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddRetailerOpen(false)}>
                  Cancel
                </Button>
                <Button
                  className="bg-revival-orange text-accent-foreground hover:bg-revival-orange/90"
                  onClick={handleAdminAddRetailer}
                >
                  Save
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="products" className="space-y-6">
          <Dialog open={addProductOpen} onOpenChange={setAddProductOpen}>
            <Card>
              <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-revival-deep-blue" />
                    All listings
                  </CardTitle>
                  <CardDescription className="mt-2 max-w-xl text-xs leading-relaxed">
                    <span className="font-medium text-foreground">Kahan se aa rahe hain: </span>
                    bundled demo products hata diye gaye — <span className="font-mono">lib/data.ts</span> mein{" "}
                    <span className="font-mono">products</span> ab khali hai. Yahan se add ki listings is
                    browser ke <span className="font-mono">localStorage</span> mein save hoti hain; production
                    mein API + DB use karein.
                  </CardDescription>
                </div>
                <Button
                  className="shrink-0 bg-revival-deep-blue text-primary-foreground hover:bg-revival-deep-blue/90"
                  onClick={() => setAddProductOpen(true)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add product
                </Button>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Source</TableHead>
                        <TableHead>ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>City</TableHead>
                        <TableHead>MRP</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Stock</TableHead>
                        <TableHead>Retailer</TableHead>
                        <TableHead className="w-[100px] text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {catalog.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="max-w-[140px]">
                            <div className="flex flex-col gap-1">
                              <Badge
                                variant={p.listingSource === "admin" ? "default" : "secondary"}
                                className="w-fit text-[10px] capitalize"
                              >
                                {p.listingSource === "admin" ? "Added here" : "From code"}
                              </Badge>
                              <span className="text-[10px] text-muted-foreground leading-tight">
                                {p.listingSource === "admin"
                                  ? "Browser localStorage"
                                  : "lib/data (empty)"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{p.id}</TableCell>
                          <TableCell className="max-w-[200px] truncate font-medium">{p.name}</TableCell>
                          <TableCell>{p.category}</TableCell>
                          <TableCell>{p.city}</TableCell>
                          <TableCell>{formatPrice(p.mrp)}</TableCell>
                          <TableCell className="font-medium text-revival-orange">
                            {formatPrice(p.sellingPrice)}
                          </TableCell>
                          <TableCell>{p.stock}</TableCell>
                          <TableCell className="text-muted-foreground">{p.retailer}</TableCell>
                          <TableCell className="text-right">
                            {p.listingSource === "admin" ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                title="Delete admin listing"
                                onClick={() => setAdminDeleteTarget({ id: p.id, name: p.name })}
                              >
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete</span>
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Add product (admin)</DialogTitle>
                <DialogDescription>
                  Form fill karke listing catalog mein jodein. Ye abhi demo storage (localStorage) use karti
                  hai.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-2">
                <div className="space-y-2">
                  <Label htmlFor="adm-name">Product name</Label>
                  <Input
                    id="adm-name"
                    value={addForm.name}
                    onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Mi Power Bank 20000mAh"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adm-desc">Description</Label>
                  <Textarea
                    id="adm-desc"
                    rows={3}
                    value={addForm.description}
                    onChange={(e) => setAddForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Short description"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={addForm.category}
                      onValueChange={(v) => setAddForm((f) => ({ ...f, category: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.name}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="adm-city">City</Label>
                    <Input
                      id="adm-city"
                      value={addForm.city}
                      onChange={(e) => setAddForm((f) => ({ ...f, city: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Retailer (shop)</Label>
                  <Select
                    disabled={retailersMerged.length === 0}
                    value={addForm.retailerId || undefined}
                    onValueChange={(v) => setAddForm((f) => ({ ...f, retailerId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          retailersMerged.length === 0
                            ? "Add a retailer first (Retailers tab)"
                            : "Choose retailer"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {retailersMerged.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.shopName} — {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="adm-mrp">MRP (₹)</Label>
                    <Input
                      id="adm-mrp"
                      type="number"
                      min={1}
                      value={addForm.mrp}
                      onChange={(e) => setAddForm((f) => ({ ...f, mrp: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="adm-sp">Selling price (₹)</Label>
                    <Input
                      id="adm-sp"
                      type="number"
                      min={1}
                      value={addForm.sellingPrice}
                      onChange={(e) => setAddForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="adm-pp">Purchase cost (₹, optional)</Label>
                    <Input
                      id="adm-pp"
                      type="number"
                      min={0}
                      value={addForm.purchasePrice}
                      onChange={(e) => setAddForm((f) => ({ ...f, purchasePrice: e.target.value }))}
                      placeholder="Auto if empty"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="adm-stock">Stock</Label>
                    <Input
                      id="adm-stock"
                      type="number"
                      min={0}
                      value={addForm.stock}
                      onChange={(e) => setAddForm((f) => ({ ...f, stock: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adm-img">Image URL (optional)</Label>
                  <Input
                    id="adm-img"
                    value={addForm.imageUrl}
                    onChange={(e) => setAddForm((f) => ({ ...f, imageUrl: e.target.value }))}
                    placeholder="https://..."
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddProductOpen(false)}>
                  Cancel
                </Button>
                <Button
                  className="bg-revival-orange text-accent-foreground hover:bg-revival-orange/90"
                  onClick={handleAdminAddProduct}
                >
                  Save listing
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="verifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-revival-orange" />
                Bill verification queue
              </CardTitle>
              <CardDescription>Verification status per bill submission</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Retailer</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Risk %</TableHead>
                      <TableHead>Submitted</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {verifications.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-mono text-xs">{v.id}</TableCell>
                        <TableCell className="max-w-[180px] truncate">{v.productName}</TableCell>
                        <TableCell>{v.retailerName}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`capitalize ${
                              v.status === "approved"
                                ? "border-revival-badge-green text-revival-badge-green"
                                : v.status === "rejected"
                                  ? "border-revival-badge-red text-revival-badge-red"
                                  : "border-revival-orange text-revival-orange"
                            }`}
                          >
                            {v.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{v.fraudScore}%</TableCell>
                        <TableCell className="text-muted-foreground">{v.submittedAt}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* MANAGERS TAB */}
        <TabsContent value="managers" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-revival-deep-blue" />
                Local Managers
              </CardTitle>
              <CardDescription>
                Manage area managers and their performance metrics
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                {platformManagers.length === 0 && (
                  <p className="col-span-full py-8 text-center text-sm text-muted-foreground">
                    No area managers on file. Add them from your back office when ready.
                  </p>
                )}
                {platformManagers.map((m) => (
                  <div key={m.id} className="rounded-xl border border-border p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-revival-deep-blue text-sm font-bold text-primary-foreground">
                          {m.name.split(" ").map((n) => n[0]).join("")}
                        </div>
                        <div>
                          <h3 className="font-medium text-foreground">{m.name}</h3>
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {m.area}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={m.status === "active"
                          ? "border-revival-badge-green text-revival-badge-green"
                          : "border-revival-badge-red text-revival-badge-red"
                        }
                      >
                        {m.status}
                      </Badge>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-3">
                      <div className="rounded-lg bg-secondary/50 p-2 text-center">
                        <p className="text-lg font-bold text-foreground">{m.retailers}</p>
                        <p className="text-[10px] text-muted-foreground">Retailers</p>
                      </div>
                      <div className="rounded-lg bg-revival-badge-green/5 p-2 text-center">
                        <p className="text-lg font-bold text-revival-badge-green">{m.approvals}</p>
                        <p className="text-[10px] text-muted-foreground">Approvals</p>
                      </div>
                      <div className="rounded-lg bg-revival-badge-red/5 p-2 text-center">
                        <p className="text-lg font-bold text-revival-badge-red">{m.rejections}</p>
                        <p className="text-[10px] text-muted-foreground">Rejections</p>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="outline" className="flex-1 text-xs">
                        View Details
                      </Button>
                      {m.status === "active" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 border-revival-badge-red text-xs text-revival-badge-red hover:bg-revival-badge-red/10"
                          onClick={() => setConfirmAction({ type: "suspend", targetName: m.name, targetId: m.id })}
                        >
                          Suspend
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className="flex-1 bg-revival-badge-green text-xs text-primary-foreground hover:bg-revival-badge-green/90"
                          onClick={() => {
                            toast.success(`${m.name} has been reactivated.`)
                          }}
                        >
                          Reactivate
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ORDERS TAB */}
        <TabsContent value="orders" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-revival-orange" />
                All Platform Orders
              </CardTitle>
              <CardDescription>
                Track and manage orders across the platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="font-mono text-xs font-medium">{o.id}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{o.productName}</TableCell>
                        <TableCell>{o.customerName}</TableCell>
                        <TableCell>{o.customerCity}</TableCell>
                        <TableCell className="font-medium">{formatPrice(o.totalAmount)}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              o.status === "delivered"
                                ? "border-revival-badge-green text-revival-badge-green"
                                : o.status === "shipped" || o.status === "packed"
                                  ? "border-revival-deep-blue text-revival-deep-blue"
                                  : o.status === "cancelled"
                                    ? "border-revival-badge-red text-revival-badge-red"
                                    : "border-revival-orange text-revival-orange"
                            }
                          >
                            {o.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{o.createdAt}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* FRAUD CENTER TAB */}
        <TabsContent value="fraud" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="border-revival-badge-red/20">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-revival-badge-red/10">
                  <AlertTriangle className="h-6 w-6 text-revival-badge-red" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{highFraudAlerts}</p>
                  <p className="text-sm text-muted-foreground">High Risk Alerts</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-revival-orange/10">
                  <ShieldCheck className="h-6 w-6 text-revival-orange" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {verifications.filter((v) => v.fraudScore <= 20).length}
                  </p>
                  <p className="text-sm text-muted-foreground">Clean Bills</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-revival-deep-blue/10">
                  <Eye className="h-6 w-6 text-revival-deep-blue" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{verifications.length}</p>
                  <p className="text-sm text-muted-foreground">Total Scanned</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-revival-badge-red" />
                Fraud Detection Log
              </CardTitle>
              <CardDescription>
                AI-powered bill analysis results sorted by risk level
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[...verifications]
                  .sort((a, b) => b.fraudScore - a.fraudScore)
                  .map((v) => (
                    <div
                      key={v.id}
                      className={`rounded-xl border p-4 ${
                        v.fraudScore > 50
                          ? "border-revival-badge-red/30 bg-revival-badge-red/5"
                          : v.fraudScore > 20
                            ? "border-revival-orange/30 bg-revival-orange/5"
                            : "border-border"
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-foreground">{v.productName}</h4>
                            <Badge
                              variant="outline"
                              className={`capitalize ${
                                v.status === "approved"
                                  ? "border-revival-badge-green text-revival-badge-green"
                                  : v.status === "rejected"
                                    ? "border-revival-badge-red text-revival-badge-red"
                                    : "border-revival-orange text-revival-orange"
                              }`}
                            >
                              {v.status}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {v.retailerName} - {v.city} - {v.category}
                          </p>
                          <p className="mt-1 rounded-md bg-secondary/50 p-2 text-xs text-muted-foreground">
                            {v.aiNotes}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-14 w-14 flex-col items-center justify-center rounded-xl text-center ${
                              v.fraudScore > 50
                                ? "bg-revival-badge-red/10"
                                : v.fraudScore > 20
                                  ? "bg-revival-orange/10"
                                  : "bg-revival-badge-green/10"
                            }`}
                          >
                            <span
                              className={`text-lg font-bold ${
                                v.fraudScore > 50
                                  ? "text-revival-badge-red"
                                  : v.fraudScore > 20
                                    ? "text-revival-orange"
                                    : "text-revival-badge-green"
                              }`}
                            >
                              {v.fraudScore}%
                            </span>
                            <span className="text-[9px] text-muted-foreground">Risk</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          <AdminInsightsTab />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <AdminSettingsTab />
        </TabsContent>
      </Tabs>

      {/* Confirm Action Dialog */}
      <Dialog open={!!confirmAction} onOpenChange={() => setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction?.type === "ban" && "Ban Retailer"}
              {confirmAction?.type === "verify" && "Verify Retailer"}
              {confirmAction?.type === "suspend" && "Suspend Manager"}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.type === "ban" &&
                `Are you sure you want to ban "${confirmAction.targetName}"? This will remove all their listings and prevent future access.`}
              {confirmAction?.type === "verify" &&
                `Confirm verification for "${confirmAction?.targetName}"? This will mark them as a trusted seller on the platform.`}
              {confirmAction?.type === "suspend" &&
                `Suspend "${confirmAction?.targetName}" from manager duties? Their assigned retailers will need to be reassigned.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button
              className={
                confirmAction?.type === "verify"
                  ? "bg-revival-badge-green text-primary-foreground hover:bg-revival-badge-green/90"
                  : "bg-revival-badge-red text-primary-foreground hover:bg-revival-badge-red/90"
              }
              onClick={handleAction}
            >
              {confirmAction?.type === "ban" && "Ban Retailer"}
              {confirmAction?.type === "verify" && "Verify Retailer"}
              {confirmAction?.type === "suspend" && "Suspend Manager"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  )
}

export default function AdminDashboard() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading admin…
        </div>
      }
    >
      <AdminDashboardReady />
    </Suspense>
  )
}
