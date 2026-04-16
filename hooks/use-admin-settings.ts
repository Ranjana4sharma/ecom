"use client"

import { useCallback, useEffect, useState } from "react"
import {
  ADMIN_SETTINGS_EVENT,
  defaultAdminSettings,
  loadAdminSettings,
  saveAdminSettings,
  type AdminSettingsState,
} from "@/lib/admin-settings-storage"

export function useAdminSettings() {
  const [settings, setSettings] = useState<AdminSettingsState>(defaultAdminSettings)

  useEffect(() => {
    setSettings(loadAdminSettings())
    const onChange = () => setSettings(loadAdminSettings())
    window.addEventListener(ADMIN_SETTINGS_EVENT, onChange)
    return () => window.removeEventListener(ADMIN_SETTINGS_EVENT, onChange)
  }, [])

  const save = useCallback((next: AdminSettingsState) => {
    saveAdminSettings(next)
    setSettings(next)
  }, [])

  return { settings, save }
}
