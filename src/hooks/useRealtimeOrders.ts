'use client'
import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export type ItemStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'

/**
 * Modifier sélectionné sur un item (migration 011).
 * Snapshot historique : on garde les noms et prix même si la config
 * du plat change après coup côté manager.
 */
export type OrderItemModifier = {
  group_name: string
  option_name: string
  price_delta: number
}

export type OrderItem = {
  id: string
  dish_id: string | null  // null possible si le plat a été supprimé du menu après la commande
  dish_name: string
  quantity: number
  unit_price: number   // maps from dish_price in DB
  notes: string | null
  is_paid: boolean
  /**
   * Nom du client ayant payé ce plat (via split bill par carte). Null tant
   * que l'item n'est pas payé, ou si payé en cash (pas de nominatif).
   * Utile au manager pour afficher "✓ Payé par Yassir" côté dashboard.
   */
  paid_by: string | null
  /**
   * Statut cuisine par plat (migration 010).
   * Peut être différent de l'order parent : ex. entrée 'ready' / plat 'preparing'.
   * Le statut de la commande = min des statuts d'items (trigger DB).
   */
  status: ItemStatus
  /**
   * Choix de personnalisation du client (migration 011).
   * Vide = plat sans options / aucune sélection.
   */
  modifiers: OrderItemModifier[]
}

export type Order = {
  id: string
  table_id: string
  table_name: string
  session_id: string | null
  guest_name: string | null
  guest_email: string | null
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'
  payment_method: 'card' | 'cash' | null
  payment_status: 'pending' | 'paid'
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
    if (!restaurantId) { setLoading(false); return }

    // Note — avril 2026 : on NE filtre PLUS sur payment_status='pending'.
    // Avant, une commande payée (cash ou carte) mais dont le service n'était
    // pas terminé (items en preparing/ready) disparaissait de la cuisine et du
    // serveur → plats fantômes jamais livrés. Maintenant on garde toutes les
    // commandes actives, y compris 'delivered' (cash à encaisser = delivered +
    // payment_status=pending). Seules les commandes 'delivered + paid' sont
    // vraiment terminées — on laisse les pages consommatrices filtrer si besoin.
    const { data, error } = await supabase
      .from('orders')
      .select(`
        id, table_id, session_id, status, payment_method, payment_status, total_amount, created_at,
        tables!inner(internal_name, restaurant_id),
        order_items(id, dish_id, dish_name, dish_price, quantity, note, is_paid, paid_by, status, order_item_modifiers(group_name, option_name, price_delta)),
        sessions(guest_name, guest_email)
      `)
      .eq('tables.restaurant_id', restaurantId)
      .in('status', ['pending', 'confirmed', 'preparing', 'ready', 'delivered'])
      .or('payment_status.eq.pending,status.neq.delivered')
      .order('created_at', { ascending: true })

    if (error) console.error('useRealtimeOrders:', error)

    if (data) {
      const mapped: Order[] = (data as any[]).map((o) => ({
        id:             o.id,
        table_id:       o.table_id,
        table_name:     o.tables?.internal_name ?? '—',
        session_id:     o.session_id ?? null,
        guest_name:     o.sessions?.guest_name ?? null,
        guest_email:    o.sessions?.guest_email ?? null,
        status:         o.status,
        payment_method: o.payment_method,
        payment_status: o.payment_status ?? 'pending',
        total_amount:   o.total_amount,
        created_at:     o.created_at,
        items: (o.order_items ?? []).map((i: any) => ({
          id:         i.id,
          dish_id:    i.dish_id ?? null,
          dish_name:  i.dish_name ?? '—',
          quantity:   i.quantity,
          unit_price: i.dish_price ?? 0,
          notes:      i.note ?? null,
          is_paid:    i.is_paid ?? false,
          paid_by:    i.paid_by ?? null,
          status:     (i.status ?? o.status ?? 'confirmed') as OrderItem['status'],
          // migration 011 — liste facultative, vide si le plat n'a pas de groupes
          modifiers:  ((i.order_item_modifiers ?? []) as any[]).map((m) => ({
            group_name:  m.group_name ?? '',
            option_name: m.option_name ?? '',
            price_delta: Number(m.price_delta ?? 0),
          })),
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
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, fetchOrders)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_items' }, fetchOrders)
      // migration 011 — les modifiers arrivent après l'insert du parent.
      // On écoute aussi pour rafraîchir la liste si un modifier est ajouté
      // ou supprimé a posteriori.
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_item_modifiers' }, fetchOrders)
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, fetchOrders]) // eslint-disable-line react-hooks/exhaustive-deps

  return { orders, loading, refetch: fetchOrders }
}
