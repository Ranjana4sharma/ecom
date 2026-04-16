"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname, useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  FileCheck,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  Bell,
  Moon,
  Sun,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useNotificationStream } from "@/hooks/use-notification-stream"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
}

interface DashboardShellProps {
  children: React.ReactNode
  title: string
  role: "retailer" | "manager" | "admin"
  navItems: NavItem[]
}

/** Match nav link to current URL (supports /admin?tab= for multi-section dashboards) */
function navHrefIsActive(pathname: string, searchParams: URLSearchParams, href: string) {
  const u = new URL(href, "http://n")
  if (u.pathname !== pathname) return false
  if (!u.search) return true
  const wantTab = u.searchParams.get("tab")
  if (wantTab === null) {
    for (const key of u.searchParams.keys()) {
      if (u.searchParams.get(key) !== searchParams.get(key)) return false
    }
    return true
  }
  const cur = searchParams.get("tab") ?? "overview"
  return cur === wantTab
}

function DashboardShellLayout({
  children,
  title,
  role,
  navItems,
  searchParams,
}: DashboardShellProps & { searchParams: URLSearchParams }) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { setTheme, resolvedTheme, theme } = useTheme()
  const [themeReady, setThemeReady] = useState(false)
  useEffect(() => {
    setThemeReady(true)
  }, [])
  const { items: liveNotifications, connected } = useNotificationStream(true)

  const roleColors = {
    retailer: "bg-revival-deep-blue",
    manager: "bg-revival-light-blue",
    admin: "bg-revival-deep-blue",
  }

  return (
    <div className="flex min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-card transition-transform lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className={cn("flex items-center gap-2 px-4 py-4", roleColors[role])}>
          <Image
            src="/images/revival-logo.png"
            alt="Revival"
            width={32}
            height={32}
            className="h-8 w-8 rounded-lg"
          />
          <div>
            <span className="font-bold text-primary-foreground">Revival</span>
            <span className="block text-[10px] text-primary-foreground/70">{title}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto text-primary-foreground lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close menu</span>
          </Button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const isActive = navHrefIsActive(pathname, searchParams, item.href)
            return (
              <Link
                key={`${item.label}:${item.href}`}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-revival-deep-blue/10 text-revival-deep-blue"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Bottom actions */}
        <div className="border-t border-border p-3">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Store
          </Link>
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-border bg-card px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Open menu</span>
          </Button>
          <h1 className="flex-1 text-lg font-semibold text-foreground">{title}</h1>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Bell className="h-4 w-4" />
                <span className="hidden sm:inline">Alerts</span>
                {liveNotifications.length > 0 && (
                  <Badge variant="secondary" className="px-1 text-[10px]">
                    {liveNotifications.length}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
              <div className="border-b px-3 py-2 text-xs text-muted-foreground">
                Real-time stream (SSE){connected ? " · live" : " · reconnecting…"}
              </div>
              <div className="max-h-72 overflow-y-auto">
                {liveNotifications.length === 0 ? (
                  <p className="p-3 text-sm text-muted-foreground">Waiting for events…</p>
                ) : (
                  liveNotifications.map((n) => (
                    <div key={n.id} className="border-b px-3 py-2 text-sm last:border-0">
                      <p className="font-medium text-foreground">{n.title}</p>
                      <p className="text-xs text-muted-foreground">{n.body}</p>
                      <p className="mt-1 text-[10px] text-muted-foreground">{n.at}</p>
                    </div>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>

          <div className="flex items-center gap-2 rounded-lg border border-border px-2 py-1">
            <Sun className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
            <Switch
              id="dashboard-theme"
              checked={themeReady && (resolvedTheme ?? theme) === "dark"}
              onCheckedChange={(c) => setTheme(c ? "dark" : "light")}
              disabled={!themeReady}
            />
            <Moon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
            <Label htmlFor="dashboard-theme" className="sr-only">
              Toggle dark mode
            </Label>
          </div>
        </header>

        {/* Content */}
        <main className="min-w-0 flex-1 overflow-x-hidden p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}

function DashboardShellWithSearch(props: DashboardShellProps) {
  const searchParams = useSearchParams()
  return <DashboardShellLayout {...props} searchParams={searchParams} />
}

export function DashboardShell(props: DashboardShellProps) {
  return (
    <Suspense
      fallback={
        <DashboardShellLayout {...props} searchParams={new URLSearchParams()} />
      }
    >
      <DashboardShellWithSearch {...props} />
    </Suspense>
  )
}
