'use client'
import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export type OrderItem = {
  id: string
  dish_name: string
  quantity: number
  unit_price: number
  notes: string | null
  customer_name: string | null  // prénom de la personne qui a commandé ce plat
}

export type Order = {
  id: string
  table_id: string
  table_name: string
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'served' | 'paid'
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
    const { data } = await supabase
      .from('orders')
      .select(`
        id, table_id, status, payment_method, total_amount, created_at,
        tables!inner(name, restaurant_id),
        order_items(id, quantity, unit_price, notes, dishes(name))
      `)
      .eq('tables.restaurant_id', restaurantId)
      .not('status', 'in', '(paid,cancelled)')
      .order('created_at', { ascending: false })

    if (data) {
      const mapped: Order[] = (data as any[]).map((o) => ({
        id: o.id,
        table_id: o.table_id,
        table_name: o.tables?.name ?? '—',
        status: o.status,
        payment_method: o.payment_method,
        total_amount: o.total_amount,
        created_at: o.created_at,
        items: (o.order_items ?? []).map((i: any) => ({
          id: i.id,
          dish_name: i.dishes?.name ?? '—',
          quantity: i.quantity,
          unit_price: i.unit_price,
          notes: i.notes,
        })),
      }))
      setOrders(mapped)
    }
    setLoading(false)
  }, [restaurantId])

  useEffect(() => {
    fetchOrders()

    const channel = supabase
      .channel(`orders-${restaurantId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        fetchOrders()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, fetchOrders])

  return { orders, loading, refetch: fetchOrders }
}
