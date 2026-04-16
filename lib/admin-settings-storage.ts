export const ADMIN_SETTINGS_STORAGE_KEY = "revival-admin-settings"
export const ADMIN_SETTINGS_EVENT = "revival-admin-settings-changed"

export interface AdminProfileSettings {
  displayName: string
  email: string
  phone: string
  title: string
}

export interface AdminPlatformSettings {
  brandDisplayName: string
  supportEmail: string
  supportPhone: string
  companyAddress: string
  taxIdLabel: string
  defaultCommissionPercent: string
  freeShippingAboveINR: string
  maintenanceMode: boolean
  requireBillOcrForNewListings: boolean
}

export interface AdminSettingsState {
  profile: AdminProfileSettings
  platform: AdminPlatformSettings
}

export function defaultAdminSettings(): AdminSettingsState {
  return {
    profile: {
      displayName: "",
      email: "",
      phone: "",
      title: "",
    },
    platform: {
      brandDisplayName: "Revival",
      supportEmail: "",
      supportPhone: "",
      companyAddress: "",
      taxIdLabel: "GSTIN",
      defaultCommissionPercent: "",
      freeShippingAboveINR: "",
      maintenanceMode: false,
      requireBillOcrForNewListings: false,
    },
  }
}

export function loadAdminSettings(): AdminSettingsState {
  const def = defaultAdminSettings()
  if (typeof window === "undefined") return def
  try {
    const raw = localStorage.getItem(ADMIN_SETTINGS_STORAGE_KEY)
    if (!raw) return def
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object") return def
    const o = parsed as Record<string, unknown>
    const profile =
      o.profile && typeof o.profile === "object" ? (o.profile as Record<string, unknown>) : {}
    const platform =
      o.platform && typeof o.platform === "object" ? (o.platform as Record<string, unknown>) : {}

    return {
      profile: {
        displayName: typeof profile.displayName === "string" ? profile.displayName : def.profile.displayName,
        email: typeof profile.email === "string" ? profile.email : def.profile.email,
        phone: typeof profile.phone === "string" ? profile.phone : def.profile.phone,
        title: typeof profile.title === "string" ? profile.title : def.profile.title,
      },
      platform: {
        brandDisplayName:
          typeof platform.brandDisplayName === "string"
            ? platform.brandDisplayName
            : def.platform.brandDisplayName,
        supportEmail:
          typeof platform.supportEmail === "string" ? platform.supportEmail : def.platform.supportEmail,
        supportPhone:
          typeof platform.supportPhone === "string" ? platform.supportPhone : def.platform.supportPhone,
        companyAddress:
          typeof platform.companyAddress === "string"
            ? platform.companyAddress
            : def.platform.companyAddress,
        taxIdLabel: typeof platform.taxIdLabel === "string" ? platform.taxIdLabel : def.platform.taxIdLabel,
        defaultCommissionPercent:
          typeof platform.defaultCommissionPercent === "string"
            ? platform.defaultCommissionPercent
            : def.platform.defaultCommissionPercent,
        freeShippingAboveINR:
          typeof platform.freeShippingAboveINR === "string"
            ? platform.freeShippingAboveINR
            : def.platform.freeShippingAboveINR,
        maintenanceMode: Boolean(platform.maintenanceMode),
        requireBillOcrForNewListings: Boolean(platform.requireBillOcrForNewListings),
      },
    }
  } catch {
    return def
  }
}

export function saveAdminSettings(state: AdminSettingsState) {
  if (typeof window === "undefined") return
  localStorage.setItem(ADMIN_SETTINGS_STORAGE_KEY, JSON.stringify(state))
  window.dispatchEvent(new Event(ADMIN_SETTINGS_EVENT))
}
