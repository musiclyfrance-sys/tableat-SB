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

/** Crée une nouvelle session pour un client à une table
 *
 *  L'email est optionnel : l'identification initiale ne demande que le prénom
 *  (cf. migration 009). L'email est collecté plus tard, après paiement, via
 *  updateSessionEmail() quand le client souhaite recevoir la facture par mail.
 */
export async function createSession(params: {
  restaurantId: string
  tableId: string
  guestName: string
  guestEmail?: string | null
  language: 'fr' | 'ar' | 'en'
}): Promise<Session> {
  const email = params.guestEmail?.trim() || null
  const { data, error } = await db()
    .from('sessions')
    .insert({
      restaurant_id: params.restaurantId,
      table_id: params.tableId,
      guest_name: params.guestName,
      guest_email: email,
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

/** Renseigne/écrase l'email d'une session — utilisé après paiement pour l'envoi facture */
export async function updateSessionEmail(sessionId: string, email: string): Promise<void> {
  const clean = email.trim().toLowerCase()
  if (!clean) return
  const { error } = await db()
    .from('sessions')
    .update({ guest_email: clean })
    .eq('id', sessionId)
  if (error) throw error
}

export async function closeSession(sessionId: string) {
  const { error } = await db()
    .from('sessions')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('id', sessionId)
  if (error) throw error
}

// ── COMMANDES ─────────────────────────────────────────────────────────────────

/** Snapshot d'un modifier sélectionné — stocké avec l'order_item pour garder
 *  l'historique même si le manager change/supprime l'option plus tard. */
export type OrderItemModifierInput = {
  groupId:    string | null
  optionId:   string | null
  groupName:  string
  optionName: string
  priceDelta: number
}

/** Crée une commande + ses lignes + les modifiers en une seule opération
 *
 *  Règle importante (migration 011) : `dish_price` stocké = prix unitaire
 *  INCLUANT les suppléments modifiers. Ça garde le reste du code (cuisine,
 *  serveur, analytics, exports) simple : `quantity × dish_price` = ce que
 *  le client a réellement payé pour cette ligne. Le détail des modifiers
 *  reste consultable dans `order_item_modifiers` pour la cuisine et l'UX.
 */
export async function createOrder(params: {
  restaurantId: string
  sessionId: string
  tableId: string
  items: {
    dishId: string
    dishName: string
    dishPrice: number        // prix DE BASE du plat (sans extras)
    quantity: number
    note?: string
    modifiers?: OrderItemModifierInput[]
  }[]
}): Promise<Order> {
  // Prix unitaire réel (avec extras) par item → utilisé pour dish_price et subtotal
  const unitPrice = (i: { dishPrice: number; modifiers?: OrderItemModifierInput[] }) =>
    i.dishPrice + (i.modifiers ?? []).reduce((s, m) => s + (m.priceDelta ?? 0), 0)

  const subtotal = params.items.reduce((s, i) => s + unitPrice(i) * i.quantity, 0)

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

  // Insertion des order_items — on garde l'ordre d'entrée pour pouvoir
  // rattacher chaque modifier au bon item via l'index de retour.
  const lines = params.items.map((i) => ({
    order_id:   order.id,
    dish_id:    i.dishId,
    dish_name:  i.dishName,
    dish_price: unitPrice(i),  // snapshot UNITAIRE avec extras
    quantity:   i.quantity,
    note:       i.note ?? null,
    is_paid:    false,
  }))
  const { data: insertedItems, error: itemsErr } = await db()
    .from('order_items')
    .insert(lines)
    .select('id')
  if (itemsErr) throw itemsErr

  // Insertion des modifiers (snapshot). Postgres garantit que le retour de
  // INSERT conserve l'ordre des lignes envoyées → on peut zipper par index.
  const modifierRows: any[] = []
  ;(insertedItems as any[] | null)?.forEach((row: any, idx: number) => {
    const src = params.items[idx]
    if (!src?.modifiers?.length) return
    src.modifiers.forEach((m, mIdx) => {
      modifierRows.push({
        order_item_id: row.id,
        group_id:      m.groupId,
        option_id:     m.optionId,
        group_name:    m.groupName,
        option_name:   m.optionName,
        price_delta:   m.priceDelta,
        display_order: mIdx,
      })
    })
  })

  if (modifierRows.length > 0) {
    const { error: modErr } = await db().from('order_item_modifiers').insert(modifierRows)
    if (modErr) {
      // Non-fatal : la commande est déjà passée. On log mais on ne fait pas
      // tomber l'UX — le pire des cas, le ticket cuisine n'affiche pas les
      // add-ons (que le note inline rattrape partiellement).
      console.warn('createOrder: modifier insert failed (non-fatal):', modErr.message)
    }
  }

  try {
    await updateTableStatus(params.tableId, 'commande_en_cours')
  } catch (e) {
    console.warn('updateTableStatus failed after createOrder (non-fatal):', e)
  }

  return order as Order
}

/** Toutes les commandes impayées d'une table (partagées entre tous les clients).
 *
 *  ⚠️ PAS de filtre sur session.status :
 *  Scénario partagé : A identifie (sessionA) et commande pour lui + son ami
 *  dans UNE seule order O_A (session_id=sessionA). L'ami scanne aussi → sessionB.
 *  A paye ses plats par carte → closeSessionAction(sessionA) ferme sessionA.
 *  Si on filtrait par session.status='active', O_A disparaîtrait de la vue de
 *  l'ami (sessionA closed) → l'ami voit plus l'addition et ne peut plus payer.
 *
 *  Les vieilles sessions de test sont filtrées par created_at (12h) en protection.
 */
export async function getTableOrders(tableId: string): Promise<OrderWithItems[]> {
  const since12h = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
  const { data, error } = await db()
    .from('orders')
    .select(`*, order_items (*), session:sessions (*)`)
    .eq('table_id', tableId)
    .eq('payment_status', 'pending')
    .gte('created_at', since12h)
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

/**
 * Marque qui va payer en cash (split bill cash) sans encore valider l'encaissement.
 *
 * Utilisé quand le client clique "Payer en cash" sur le menu : on enregistre
 * `paid_by` sur ses items (sans toucher `is_paid`) pour que le manager voie
 * côté dashboard "Sofia attend de payer cash 55 MAD" et puisse confirmer
 * l'encaissement plus tard. Quand le manager clique "Cash encaissé",
 * confirmCashPaymentAction passe is_paid=true en préservant paid_by, ce qui
 * affiche le badge "✓ Payé par Sofia" en vert.
 *
 * Sans ce mécanisme, les items cash sortent du dashboard avec juste "✓ Payé"
 * sans nom — impossible de tracer qui a payé quoi en split bill cash.
 */
export async function markItemsForCashPending(params: {
  itemIds: string[]
  paidBy: string
}) {
  if (params.itemIds.length === 0) return
  const { error } = await db()
    .from('order_items')
    .update({ paid_by: params.paidBy })
    .in('id', params.itemIds)
  if (error) throw error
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
