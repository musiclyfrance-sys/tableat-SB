'use client'
import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export type ServerCall = {
  id: string
  table_id: string
  table_name: string
  reason: 'call' | 'payment_cash'
  guest_name: string | null
  status: 'pending' | 'handled'
  created_at: string
}

export function useRealtimeServerCalls(restaurantId: string) {
  const [serverCalls, setServerCalls] = useState<ServerCall[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const fetchServerCalls = useCallback(async () => {
    if (!restaurantId) { setLoading(false); return }

    const { data } = await supabase
      .from('server_calls')
      .select('id, table_id, reason, guest_name, status, created_at, tables(internal_name)')
      .eq('restaurant_id', restaurantId)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })

    if (data) {
      setServerCalls((data as any[]).map((sc: any) => ({
        id: sc.id,
        table_id: sc.table_id,
        table_name: sc.tables?.internal_name ?? '—',
        reason: sc.reason,
        guest_name: sc.guest_name ?? null,
        status: sc.status,
        created_at: sc.created_at,
      })))
    }
    setLoading(false)
  }, [restaurantId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!restaurantId) { setLoading(false); return }
    fetchServerCalls()

    const channel = supabase
      .channel(`server-calls-${restaurantId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'server_calls',
        filter: `restaurant_id=eq.${restaurantId}`,
      }, () => fetchServerCalls())
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, fetchServerCalls]) // eslint-disable-line react-hooks/exhaustive-deps

  return { serverCalls, loading, refetch: fetchServerCalls }
}
