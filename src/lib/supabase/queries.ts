// ============================================================
// TABLEAT — Supabase queries centralisées
// ============================================================
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient as createBrowserClient } from './client'
import type { Database } from '@/types/database'

// Helper : retourne le client casté en `any` pour bypasser les types stricts Supabase
function db() { return createBrowserClient() as any }

export type Restaurant = Database['public']['Tables']['restaurants']['Row']
export type Table      = Database['public']['Tables']['tables']['Row']
export type Category   = Database['public']['Tables']['categories']['Row']
export type Dish       = Database['public']['Tables']['dishes']['Row']
export type Session    = Database['public']['Tables']['sessions']['Row']
export type Order      = Database['public']['Tables']['orders']['Row']
export type OrderItem  = Database['public']['Tables']['order_items']['Row']
export type ServerCall = Database['public']['Tables']['server_calls']['Row']

export type CategoryWithDishes = Category & { dishes: Dish[] }
export type OrderWithItems     = Order & { order_items: OrderItem[]; session: Session | null }

// ── RESTAURANT ────────────────────────────────────────────────────────────────

export async function getRestaurantBySlug(slug: string) {
  const { data, error } = await db()
    .from('restaurants')
    .select('*')
    .eq('slug', slug)
    .single()
  if (error) throw error
  return data as Restaurant
}

export async function getRestaurantById(id: string) {
  const { data, error } = await db()
    .from('restaurants')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data as Restaurant
}

export async function updateRestaurant(id: string, updates: Record<string, unknown>): Promise<void> {
  const { error } = await db().from('restaurants').update(updates).eq('id', id)
  if (error) throw error
}

// ── TABLES ────────────────────────────────────────────────────────────────────

export async function getTableByQrToken(qrToken: string) {
  const { data, error } = await db()
    .from('tables')
    .select('*')
    .eq('qr_token', qrToken)
    .eq('is_active', true)
    .single()
  if (error) throw error
  return data as Table
}

export async function getTablesByRestaurant(restaurantId: string) {
  const { data, error } = await db()
    .from('tables')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('is_active', true)
    .order('internal_name')
  if (error) throw error
  return (data ?? []) as Table[]
}

export async function updateTableStatus(tableId: string, status: Table['status']) {
  const { error } = await db()
    .from('tables')
    .update({ status })
    .eq('id', tableId)
  if (error) throw error
}

export async function upsertTable(restaurantId: string, internalName: string, qrToken: string) {
  const { data, error } = await db()
    .from('tables')
    .upsert(
      { restaurant_id: restaurantId, internal_name: internalName, qr_token: qrToken },
      { onConflict: 'qr_token' }
    )
    .select()
    .single()
  if (error) throw error
  return data as Table
}

export async function deleteTable(tableId: string) {
  const { error } = await db()
    .from('tables')
    .update({ is_active: false })
    .eq('id', tableId)
  if (error) throw error
}

// ── MENU ──────────────────────────────────────────────────────────────────────

export async function getMenuByRestaurant(restaurantId: string): Promise<CategoryWithDishes[]> {
  const { data, error } = await db()
    .from('categories')
    .select(`*, dishes (*)`)
    .eq('restaurant_id', restaurantId)
    .eq('is_active', true)
    .order('display_order')
  if (error) throw error
  return ((data ?? []) as CategoryWithDishes[]).map((cat) => ({
    ...cat,
    dishes: (cat.dishes ?? []).sort((a: any, b: any) => a.display_order - b.display_order),
  }))
}

export async function updateDishAvailability(dishId: string, isAvailable: boolean) {
  const { error } = await db()
    .from('dishes')
    .update({ is_available: isAvailable })
    .eq('id', dishId)
  if (error) throw error
}

// ── SESSIONS ──────────────────────────────────────────────────────────────────

/** Récupère toutes les sessions actives pour une table */
export async function getActiveSessionsForTable(tableId: string): Promise<Session[]> {
  const { data, error } = await db()
    .from('sessions')
    .select('*')
    .eq('table_id', tableId)
    .eq('status', 'active')
  if (error) throw error
  return (data ?? []) as Session[]
}

/** Crée une nouvelle session pour un client à une table */
export async function createSession(params: {
  restaurantId: string
  tableId: string
  guestName: string
  guestEmail: string
  language: 'fr' | 'ar' | 'en'
}): Promise<Session> {
  const { data, error } = await db()
    .from('sessions')
    .insert({
      restaurant_id: params.restaurantId,
      table_id: params.tableId,
      guest_name: params.guestName,
      guest_email: params.guestEmail,
      language: params.language,
      status: 'active',
    })
    .select()
    .single()
  if (error) throw error
  try {
    await updateTableStatus(params.tableId, 'commande_en_cours')
  } catch (e) {
    console.warn('updateTableStatus failed after createSession (non-fatal):', e)
  }
  return data as Session
}

export async function closeSession(sessionId: string) {
  const { error } = await db()
    .from('sessions')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('id', sessionId)
  if (error) throw error
}

// ── COMMANDES ─────────────────────────────────────────────────────────────────

/** Crée une commande + ses lignes en une seule opération */
export async function createOrder(params: {
  restaurantId: string
  sessionId: string
  tableId: string
  items: { dishId: string; dishName: string; dishPrice: number; quantity: number; note?: string }[]
}): Promise<Order> {
  const subtotal = params.items.reduce((s, i) => s + i.dishPrice * i.quantity, 0)

  const { data: order, error: orderErr } = await db()
    .from('orders')
    .insert({
      restaurant_id: params.restaurantId,
      session_id: params.sessionId,
      table_id: params.tableId,
      status: 'pending',
      payment_status: 'pending',
      subtotal,
      total_amount: subtotal,
    })
    .select()
    .single()
  if (orderErr) throw orderErr

  const lines = params.items.map((i) => ({
    order_id: order.id,
    dish_id: i.dishId,
    dish_name: i.dishName,
    dish_price: i.dishPrice,
    quantity: i.quantity,
    note: i.note ?? null,
    is_paid: false,
  }))
  const { error: itemsErr } = await db().from('order_items').insert(lines)
  if (itemsErr) throw itemsErr

  try {
    await updateTableStatus(params.tableId, 'commande_en_cours')
  } catch (e) {
    console.warn('updateTableStatus failed after createOrder (non-fatal):', e)
  }

  return order as Order
}

/** Toutes les commandes actives pour une table (partagées entre tous les clients)
 *  Filtre sur les sessions actives uniquement pour éviter d'afficher les vieilles sessions de test. */
export async function getTableOrders(tableId: string): Promise<OrderWithItems[]> {
  const { data, error } = await db()
    .from('orders')
    .select(`*, order_items (*), session:sessions!inner (*)`)
    .eq('table_id', tableId)
    .eq('payment_status', 'pending')
    .eq('session.status', 'active')
    .order('created_at')
  if (error) throw error
  return (data ?? []) as unknown as OrderWithItems[]
}

/**
 * Commandes à suivre après paiement cash anticipé.
 * La session est déjà fermée mais les commandes sont encore en préparation
 * (payment_status='pending', session.status='closed').
 * Pas de filtre sur session.status — on suit par table_id uniquement.
 */
export async function getTableOrdersForTracking(tableId: string): Promise<OrderWithItems[]> {
  // Pas de filtre payment_status : fonctionne pour cash (pending) ET carte (paid)
  // Filtre sur statuts actifs en cuisine uniquement — delivered inclus pour détecter la fin
  // Filtre 2h pour ne pas remonter de vieilles sessions de la même table
  const since = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  const { data, error } = await db()
    .from('orders')
    .select(`*, order_items (*)`)
    .eq('table_id', tableId)
    .in('status', ['pending', 'confirmed', 'preparing', 'ready', 'delivered'])
    .gte('created_at', since)
    .order('created_at')
  if (error) throw error
  return (data ?? []) as unknown as OrderWithItems[]
}

/** Toutes les commandes actives d'un restaurant (pour le dashboard) */
export async function getRestaurantActiveOrders(restaurantId: string): Promise<OrderWithItems[]> {
  const { data, error } = await db()
    .from('orders')
    .select(`*, order_items (*), session:sessions (*)`)
    .eq('restaurant_id', restaurantId)
    .in('status', ['pending', 'confirmed', 'preparing', 'ready'])
    .order('created_at')
  if (error) throw error
  return (data ?? []) as unknown as OrderWithItems[]
}

export async function updateOrderStatus(orderId: string, status: Order['status']) {
  const { error } = await db()
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', orderId)
  if (error) throw error
}

/** Marquer des items comme payés + clore la commande si tout est payé
 *
 *  ⚠️ RÈGLE CRITIQUE : on ne met payment_status='paid' QUE si la commande est
 *  déjà 'delivered'. Sinon la cuisine filtre par payment_status='pending' et
 *  PERD de vue la commande → plats jamais préparés / livrés.
 *
 *  Quand la commande n'est pas encore livrée :
 *  - is_paid=true sur les items (paiement mémorisé)
 *  - payment_method + tip_amount stockés sur l'order
 *  - payment_status reste 'pending' → cuisine continue à voir la commande
 *  - updateOrderStatusAction('delivered') finalisera payment_status='paid'
 */
export async function markItemsPaid(params: {
  itemIds: string[]
  paidBy: string
  orderId: string
  tipAmount: number
  paymentMethod: 'cash' | 'card'
}) {
  const { error: itemErr } = await db()
    .from('order_items')
    .update({ is_paid: true, paid_by: params.paidBy })
    .in('id', params.itemIds)
  if (itemErr) throw itemErr

  const { data: remaining } = await db()
    .from('order_items')
    .select('id')
    .eq('order_id', params.orderId)
    .eq('is_paid', false)

  if (!remaining || remaining.length === 0) {
    // Tous les items de cette commande sont payés.
    // On vérifie si la cuisine a déjà livré avant de mettre payment_status='paid'.
    const { data: orderRow } = await db()
      .from('orders')
      .select('status')
      .eq('id', params.orderId)
      .maybeSingle()

    const isDelivered = orderRow?.status === 'delivered'

    if (isDelivered) {
      // Cuisine terminée → on peut mettre payment_status='paid' en toute sécurité
      const { error: orderErr } = await db()
        .from('orders')
        .update({
          payment_status: 'paid',
          payment_method: params.paymentMethod,
          tip_amount: params.tipAmount,
          updated_at: new Date().toISOString(),
        })
        .eq('id', params.orderId)
      if (orderErr) throw orderErr
    } else {
      // Cuisine encore en cours → garder payment_status='pending' pour que la
      // cuisine continue à voir la commande. On stocke juste la méthode et le tip.
      // updateOrderStatusAction finalisera payment_status quand la livraison est faite.
      const { error: orderErr } = await db()
        .from('orders')
        .update({
          payment_method: params.paymentMethod,
          tip_amount: params.tipAmount,
          updated_at: new Date().toISOString(),
        })
        .eq('id', params.orderId)
      if (orderErr) throw orderErr
    }
  }
}

// ── APPELS SERVEUR ────────────────────────────────────────────────────────────

export async function createServerCall(params: {
  restaurantId: string
  sessionId: string
  tableId: string
  reason: 'call' | 'payment_cash'
  guestName?: string  // conservé pour compatibilité API mais non stocké (pas de colonne en DB)
}): Promise<ServerCall> {
  const { data, error } = await db()
    .from('server_calls')
    .insert({
      restaurant_id: params.restaurantId,
      session_id: params.sessionId,
      table_id: params.tableId,
      reason: params.reason,
      guest_name: params.guestName ?? null,
      status: 'pending',
    })
    .select()
    .single()
  if (error) throw error

  if (params.reason === 'payment_cash') {
    try {
      await updateTableStatus(params.tableId, 'cash_a_encaisser')
    } catch (e) {
      console.warn('updateTableStatus failed after createServerCall (non-fatal):', e)
    }
  }

  return data as ServerCall
}

export async function getPendingServerCalls(restaurantId: string): Promise<ServerCall[]> {
  const { data, error } = await db()
    .from('server_calls')
    .select('*, table:tables(internal_name)')
    .eq('restaurant_id', restaurantId)
    .eq('status', 'pending')
    .order('created_at')
  if (error) throw error
  return (data ?? []) as unknown as ServerCall[]
}

export async function handleServerCall(callId: string) {
  const { error } = await db()
    .from('server_calls')
    .update({ status: 'handled', handled_at: new Date().toISOString() })
    .eq('id', callId)
  if (error) throw error
}
