"use client"

import { useEffect, useState } from "react"
import { Settings, User, Building2, Shield } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { useAdminSettings } from "@/hooks/use-admin-settings"
import type { AdminSettingsState } from "@/lib/admin-settings-storage"
import { loadAdminSettings } from "@/lib/admin-settings-storage"
import { toast } from "sonner"

export function AdminSettingsTab() {
  const { settings, save } = useAdminSettings()
  const [draft, setDraft] = useState<AdminSettingsState>(settings)

  useEffect(() => {
    setDraft(settings)
  }, [settings])

  const setProfile = (partial: Partial<AdminSettingsState["profile"]>) => {
    setDraft((d) => ({ ...d, profile: { ...d.profile, ...partial } }))
  }

  const setPlatform = (partial: Partial<AdminSettingsState["platform"]>) => {
    setDraft((d) => ({ ...d, platform: { ...d.platform, ...partial } }))
  }

  const handleSave = () => {
    save(draft)
    toast.success("Settings saved for this browser (localStorage).")
  }

  const handleReload = () => {
    const next = loadAdminSettings()
    setDraft(next)
    toast.message("Reloaded saved values.")
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-5 w-5 text-revival-deep-blue" />
            Your profile
          </CardTitle>
          <CardDescription>
            Shown in audit trails and exports. Does not replace SSO — wire identity when you add auth.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="adm-name">Display name</Label>
            <Input
              id="adm-name"
              value={draft.profile.displayName}
              onChange={(e) => setProfile({ displayName: e.target.value })}
              placeholder="e.g. Operations lead"
              autoComplete="name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adm-title">Role / title</Label>
            <Input
              id="adm-title"
              value={draft.profile.title}
              onChange={(e) => setProfile({ title: e.target.value })}
              placeholder="e.g. Super Admin"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adm-email">Work email</Label>
            <Input
              id="adm-email"
              type="email"
              value={draft.profile.email}
              onChange={(e) => setProfile({ email: e.target.value })}
              placeholder="you@company.com"
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adm-phone">Phone</Label>
            <Input
              id="adm-phone"
              type="tel"
              value={draft.profile.phone}
              onChange={(e) => setProfile({ phone: e.target.value })}
              placeholder="+91 …"
              autoComplete="tel"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-5 w-5 text-revival-orange" />
            Platform &amp; storefront
          </CardTitle>
          <CardDescription>
            Defaults for policies and support contacts. Connect these to your DB when you go live.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="adm-brand">Brand name (public)</Label>
              <Input
                id="adm-brand"
                value={draft.platform.brandDisplayName}
                onChange={(e) => setPlatform({ brandDisplayName: e.target.value })}
                placeholder="Marketplace brand"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adm-sup-email">Support email</Label>
              <Input
                id="adm-sup-email"
                type="email"
                value={draft.platform.supportEmail}
                onChange={(e) => setPlatform({ supportEmail: e.target.value })}
                placeholder="support@…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adm-sup-phone">Support phone</Label>
              <Input
                id="adm-sup-phone"
                type="tel"
                value={draft.platform.supportPhone}
                onChange={(e) => setPlatform({ supportPhone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adm-tax">Tax ID label</Label>
              <Input
                id="adm-tax"
                value={draft.platform.taxIdLabel}
                onChange={(e) => setPlatform({ taxIdLabel: e.target.value })}
                placeholder="GSTIN"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adm-comm">Default commission (%)</Label>
              <Input
                id="adm-comm"
                inputMode="decimal"
                value={draft.platform.defaultCommissionPercent}
                onChange={(e) => setPlatform({ defaultCommissionPercent: e.target.value })}
                placeholder="e.g. 8"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adm-ship">Free shipping above (₹)</Label>
              <Input
                id="adm-ship"
                inputMode="numeric"
                value={draft.platform.freeShippingAboveINR}
                onChange={(e) => setPlatform({ freeShippingAboveINR: e.target.value })}
                placeholder="Min cart for free delivery"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="adm-addr">Registered / office address</Label>
            <Textarea
              id="adm-addr"
              rows={3}
              value={draft.platform.companyAddress}
              onChange={(e) => setPlatform({ companyAddress: e.target.value })}
              placeholder="Legal entity address for invoices and policies"
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
            <div className="flex gap-3">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">Maintenance mode</p>
                <p className="text-xs text-muted-foreground">
                  When on, show a banner idea in your shell — hook <span className="font-mono">maintenanceMode</span> in
                  layout when you implement it.
                </p>
              </div>
            </div>
            <Switch
              checked={draft.platform.maintenanceMode}
              onCheckedChange={(v) => setPlatform({ maintenanceMode: v })}
              aria-label="Maintenance mode"
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
            <div>
              <p className="text-sm font-medium text-foreground">Require bill upload for new listings</p>
              <p className="text-xs text-muted-foreground">
                Policy flag only — enforce in <span className="font-mono">add-product</span> flow when you wire it.
              </p>
            </div>
            <Switch
              checked={draft.platform.requireBillOcrForNewListings}
              onCheckedChange={(v) => setPlatform({ requireBillOcrForNewListings: v })}
              aria-label="Require bill for new listings"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Settings className="h-5 w-5 text-revival-deep-blue" />
            Storage
          </CardTitle>
          <CardDescription>
            Values are stored in this browser only (<span className="font-mono">revival-admin-settings</span>) until
            you add an API.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button type="button" className="bg-revival-deep-blue text-primary-foreground" onClick={handleSave}>
            Save settings
          </Button>
          <Button type="button" variant="outline" onClick={handleReload}>
            Reload saved
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
