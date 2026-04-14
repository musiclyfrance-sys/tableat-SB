'use client'
import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export type Table = {
  id: string
  name: string       // = internal_name en DB
  qr_token: string
  status: 'libre' | 'commande_en_cours' | 'servi_attente_paiement' | 'cash_a_encaisser'
  is_active: boolean
}

export function useRealtimeTables(restaurantId: string) {
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const fetchTables = useCallback(async () => {
    const { data } = await supabase
      .from('tables')
      .select('id, internal_name, qr_token, status, is_active')
      .eq('restaurant_id', restaurantId)
      .eq('is_active', true)
      .order('internal_name')

    if (data) {
      setTables(data.map((t: any) => ({
        id: t.id,
        name: t.internal_name,
        qr_token: t.qr_token,
        status: t.status,
        is_active: t.is_active,
      })))
    }
    setLoading(false)
  }, [restaurantId])

  useEffect(() => {
    if (!restaurantId) {
      setLoading(false)
      return
    }
    fetchTables()

    const channel = supabase
      .channel(`tables-${restaurantId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'tables',
        filter: `restaurant_id=eq.${restaurantId}`,
      }, () => fetchTables())
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, fetchTables])

  return { tables, loading, refetch: fetchTables }
}
