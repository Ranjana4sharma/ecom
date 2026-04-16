"use client"

import { useEffect, useState } from "react"
import { Store, Bell, Settings } from "lucide-react"
import { retailerNavItems } from "@/lib/retailer-nav"
import { DashboardShell } from "@/components/revival/dashboard-shell"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import {
  defaultRetailerSettings,
  loadRetailerSettings,
  saveRetailerSettings,
  type RetailerSettingsState,
} from "@/lib/retailer-settings-storage"
import { toast } from "sonner"

export default function RetailerSettingsPage() {
  const [draft, setDraft] = useState<RetailerSettingsState>(defaultRetailerSettings)

  useEffect(() => {
    setDraft(loadRetailerSettings())
  }, [])

  const save = () => {
    saveRetailerSettings(draft)
    toast.success("Retailer settings saved on this device.")
  }

  const reload = () => {
    setDraft(loadRetailerSettings())
    toast.message("Reloaded saved values.")
  }

  return (
    <DashboardShell title="Store settings" role="retailer" navItems={retailerNavItems}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground">Settings</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Shop profile and notification preferences — stored locally until your retailer API exists.
        </p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Store className="h-5 w-5 text-revival-deep-blue" />
              Shop &amp; contact
            </CardTitle>
            <CardDescription>How buyers and ops can reach you.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rs-contact">Contact name</Label>
              <Input
                id="rs-contact"
                value={draft.contactName}
                onChange={(e) => setDraft((d) => ({ ...d, contactName: e.target.value }))}
                placeholder="Primary contact"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rs-shop">Public shop name</Label>
              <Input
                id="rs-shop"
                value={draft.shopPublicName}
                onChange={(e) => setDraft((d) => ({ ...d, shopPublicName: e.target.value }))}
                placeholder="As shown on listings"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rs-mail">Notification email</Label>
              <Input
                id="rs-mail"
                type="email"
                value={draft.notificationEmail}
                onChange={(e) => setDraft((d) => ({ ...d, notificationEmail: e.target.value }))}
                placeholder="orders@…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rs-phone">Phone</Label>
              <Input
                id="rs-phone"
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="rs-pickup">Pickup / warehouse address</Label>
              <Textarea
                id="rs-pickup"
                rows={3}
                value={draft.pickupAddress}
                onChange={(e) => setDraft((d) => ({ ...d, pickupAddress: e.target.value }))}
                placeholder="For carrier pickups and internal reference"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-5 w-5 text-revival-orange" />
              Alerts &amp; payouts
            </CardTitle>
            <CardDescription>Optional notes for your finance flow.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rs-thresh">Low-stock alert threshold (units)</Label>
              <Input
                id="rs-thresh"
                inputMode="numeric"
                value={draft.lowStockAlertThreshold}
                onChange={(e) => setDraft((d) => ({ ...d, lowStockAlertThreshold: e.target.value }))}
                placeholder="e.g. 5"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rs-payout">Payout preference (note only)</Label>
              <Input
                id="rs-payout"
                value={draft.payoutNote}
                onChange={(e) => setDraft((d) => ({ ...d, payoutNote: e.target.value }))}
                placeholder="UPI / bank ref — for your records"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
              <div>
                <p className="text-sm font-medium text-foreground">Email alerts</p>
                <p className="text-xs text-muted-foreground">Toggle for when notifications are wired.</p>
              </div>
              <Switch
                checked={draft.receiveEmailAlerts}
                onCheckedChange={(v) => setDraft((d) => ({ ...d, receiveEmailAlerts: v }))}
                aria-label="Email alerts"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Storage</CardTitle>
            <CardDescription>
              Key <span className="font-mono">revival-retailer-settings</span> in localStorage.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button type="button" className="bg-revival-orange text-accent-foreground" onClick={save}>
              Save settings
            </Button>
            <Button type="button" variant="outline" onClick={reload}>
              Reload saved
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  )
}
