'use client'
import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export type OrderItem = {
  id: string
  dish_name: string
  quantity: number
  unit_price: number   // maps from dish_price in DB
  notes: string | null // maps from note (singular) in DB
  is_paid: boolean
}

export type Order = {
  id: string
  table_id: string
  table_name: string
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'
  payment_method: 'card' | 'cash' | null
  total_amount: number
  created_at: string
  items: OrderItem[]
}

export function useRealtimeOrders(restaurantId: string) {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const fetchOrders = useCallback(async () => {
    if (!restaurantId) {
      setLoading(false)
      return
    }
    const { data } = await supabase
      .from('orders')
      .select(`
        id, table_id, status, payment_method, total_amount, created_at,
        tables!inner(internal_name, restaurant_id),
        order_items(id, dish_name, dish_price, quantity, note, is_paid)
      `)
      .eq('tables.restaurant_id', restaurantId)
      .in('status', ['pending', 'confirmed', 'preparing', 'ready'])
      .order('created_at', { ascending: false })

    if (data) {
      const mapped: Order[] = (data as any[]).map((o) => ({
        id: o.id,
        table_id: o.table_id,
        table_name: o.tables?.internal_name ?? '—',
        status: o.status,
        payment_method: o.payment_method,
        total_amount: o.total_amount,
        created_at: o.created_at,
        items: (o.order_items ?? []).map((i: any) => ({
          id: i.id,
          dish_name: i.dish_name ?? '—',
          quantity: i.quantity,
          unit_price: i.dish_price,
          notes: i.note ?? null,
          is_paid: i.is_paid ?? false,
        })),
      }))
      setOrders(mapped)
    }
    setLoading(false)
  }, [restaurantId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchOrders()

    if (!restaurantId) return

    const channel = supabase
      .channel(`orders-${restaurantId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        fetchOrders()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, fetchOrders]) // eslint-disable-line react-hooks/exhaustive-deps

  return { orders, loading, refetch: fetchOrders }
}
