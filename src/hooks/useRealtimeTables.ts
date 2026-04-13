'use client'
import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export type Table = {
  id: string
  name: string
  capacity: number
  status: 'libre' | 'commande_en_cours' | 'servi_attente_paiement' | 'cash_a_encaisser'
  qr_code_url: string | null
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
      .select('id, name, capacity, status, qr_code_url')
      .eq('restaurant_id', restaurantId)
      .order('name')

    if (data) setTables(data as Table[])
    setLoading(false)
  }, [restaurantId])

  useEffect(() => {
    fetchTables()

    const channel = supabase
      .channel(`tables-${restaurantId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'tables' }, (payload) => {
        setTables((prev) =>
          prev.map((t) => t.id === payload.new.id ? { ...t, ...payload.new as Table } : t)
        )
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, fetchTables])

  return { tables, loading, refetch: fetchTables }
}
