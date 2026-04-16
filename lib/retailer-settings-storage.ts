export const RETAILER_SETTINGS_STORAGE_KEY = "revival-retailer-settings"
export const RETAILER_SETTINGS_EVENT = "revival-retailer-settings-changed"

export interface RetailerSettingsState {
  contactName: string
  shopPublicName: string
  notificationEmail: string
  phone: string
  pickupAddress: string
  payoutNote: string
  lowStockAlertThreshold: string
  receiveEmailAlerts: boolean
}

export function defaultRetailerSettings(): RetailerSettingsState {
  return {
    contactName: "",
    shopPublicName: "",
    notificationEmail: "",
    phone: "",
    pickupAddress: "",
    payoutNote: "",
    lowStockAlertThreshold: "",
    receiveEmailAlerts: true,
  }
}

export function loadRetailerSettings(): RetailerSettingsState {
  const def = defaultRetailerSettings()
  if (typeof window === "undefined") return def
  try {
    const raw = localStorage.getItem(RETAILER_SETTINGS_STORAGE_KEY)
    if (!raw) return def
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object") return def
    const o = parsed as Record<string, unknown>
    return {
      contactName: typeof o.contactName === "string" ? o.contactName : def.contactName,
      shopPublicName: typeof o.shopPublicName === "string" ? o.shopPublicName : def.shopPublicName,
      notificationEmail:
        typeof o.notificationEmail === "string" ? o.notificationEmail : def.notificationEmail,
      phone: typeof o.phone === "string" ? o.phone : def.phone,
      pickupAddress: typeof o.pickupAddress === "string" ? o.pickupAddress : def.pickupAddress,
      payoutNote: typeof o.payoutNote === "string" ? o.payoutNote : def.payoutNote,
      lowStockAlertThreshold:
        typeof o.lowStockAlertThreshold === "string"
          ? o.lowStockAlertThreshold
          : def.lowStockAlertThreshold,
      receiveEmailAlerts:
        typeof o.receiveEmailAlerts === "boolean" ? o.receiveEmailAlerts : def.receiveEmailAlerts,
    }
  } catch {
    return def
  }
}

export function saveRetailerSettings(state: RetailerSettingsState) {
  if (typeof window === "undefined") return
  localStorage.setItem(RETAILER_SETTINGS_STORAGE_KEY, JSON.stringify(state))
  window.dispatchEvent(new Event(RETAILER_SETTINGS_EVENT))
}
