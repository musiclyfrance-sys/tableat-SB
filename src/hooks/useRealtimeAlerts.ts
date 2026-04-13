'use client'
import { useEffect, useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { toast } from 'sonner'

export type Alert = {
  id: string
  type: 'server_call' | 'cash' | 'ready'
  table_name: string
  message: string
  created_at: string
  handled: boolean
}

export function useRealtimeAlerts(restaurantId: string) {
  const [alerts, setAlerts] = useState<Alert[]>([])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    const channel = supabase
      .channel(`alerts-${restaurantId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'server_calls',
      }, (payload) => {
        const newAlert: Alert = {
          id: payload.new.id,
          type: 'server_call',
          table_name: payload.new.table_id,
          message: `La table demande le serveur`,
          created_at: payload.new.created_at,
          handled: false,
        }
        setAlerts((prev) => [newAlert, ...prev])
        toast('🔔 Appel serveur', {
          description: newAlert.message,
          duration: 8000,
        })
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [restaurantId])

  const handleAlert = (id: string) => {
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, handled: true } : a))
  }

  const pendingAlerts = alerts.filter((a) => !a.handled)

  return { alerts, pendingAlerts, handleAlert }
}
