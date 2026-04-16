"use client"

import { useEffect, useRef, useState } from "react"

export type RevivalNotification = {
  id: string
  type: string
  title: string
  body: string
  at: string
  read?: boolean
}

export function useNotificationStream(enabled: boolean) {
  const [items, setItems] = useState<RevivalNotification[]>([])
  const [connected, setConnected] = useState(false)
  const ref = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!enabled) return

    const es = new EventSource("/api/notifications/stream")
    ref.current = es
    es.onopen = () => setConnected(true)
    es.onerror = () => setConnected(false)

    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as { type?: string; id?: string; title?: string; body?: string; at?: string }
        if (data.type === "notification" && data.id && data.title && data.body && data.at) {
          setItems((prev) =>
            [{ id: data.id!, type: data.type, title: data.title!, body: data.body!, at: data.at! }, ...prev].slice(0, 30)
          )
        }
      } catch {
        /* ignore malformed */
      }
    }

    return () => {
      es.close()
      ref.current = null
      setConnected(false)
    }
  }, [enabled])

  const markAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  return { items, connected, markAllRead }
}
