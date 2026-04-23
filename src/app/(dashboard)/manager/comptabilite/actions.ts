'use server'

import { createAdminClient } from '@/lib/supabase/server'

// V1 Maroc : on n'effectue AUCUN calcul de TVA / charges. Les prix affichés sur
// l'app sont tels quels — le restaurant gère ses déclarations à part avec son
// expert-comptable. Tableat montre simplement le CA encaissé, ventilé par mode
// de paiement, avec le détail des commandes.

export type ComptaOrderRow = {
  id: string
  date: string              // "2026-04-19"
  heure: string             // "19:42"
  table: string             // "Table 3"
  client: string            // prénom client
  plats: string             // "×1 Tacos, ×2 Couscous"
  total: number             // total encaissé (prix affiché au client)
  pourboire: number         // tip_amount en base
  mode_paiement: 'Carte' | 'Cash' | 'Perte'
}

export type ComptaData = {
  rows: ComptaOrderRow[]
  totaux: {
    nb_commandes: number
    ca: number                 // CA total encaissé (carte + cash)
    pourboires_carte: number   // pourboires encaissés par carte (à reverser aux serveurs)
    carte: number
    cash: number
    perte: number              // write-offs
    couverts: number           // approximation = nb de commandes
  }
}

export async function getComptabiliteDataAction(
  restaurantId: string,
  fromDate: string,
  toDate: string,
): Promise<ComptaData> {
  const empty: ComptaData = {
    rows: [],
    totaux: {
      nb_commandes: 0, ca: 0, pourboires_carte: 0,
      carte: 0, cash: 0, perte: 0, couverts: 0,
    },
  }

  if (!restaurantId) return empty

  const admin = createAdminClient() as any

  const { data: orders } = await admin
    .from('orders')
    .select(`
      id, total_amount, payment_method, tip_amount, created_at, table_id, session_id,
      tables!inner(restaurant_id, internal_name),
      sessions(guest_name),
      order_items(quantity, dish_name)
    `)
    .eq('tables.restaurant_id', restaurantId)
    .eq('payment_status', 'paid')
    .gte('created_at', fromDate + 'T00:00:00')
    .lte('created_at', toDate + 'T23:59:59')
    .order('created_at', { ascending: false })

  if (!orders?.length) return empty

  const rows: ComptaOrderRow[] = []
  let ca = 0
  let pourboires_carte = 0
  let carte = 0
  let cash = 0
  let perte = 0

  for (const order of orders as any[]) {
    const total    = (order.total_amount as number) ?? 0
    const tip      = (order.tip_amount as number) ?? 0
    const method   = order.payment_method as 'card' | 'cash' | null
    const dateRaw  = new Date(order.created_at)
    const date     = dateRaw.toISOString().slice(0, 10)
    const heure    = dateRaw.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    const table    = order.tables?.internal_name ?? '—'
    const client   = order.sessions?.guest_name ?? '—'
    const plats    = ((order.order_items ?? []) as any[])
      .map((i) => `×${i.quantity} ${i.dish_name}`)
      .join(', ')

    const mode_paiement: 'Carte' | 'Cash' | 'Perte' =
      method === 'card' ? 'Carte'
      : method === 'cash' ? 'Cash'
      : 'Perte' // payment_method=null + paid = write-off (table libérée manuellement)

    rows.push({
      id: order.id,
      date,
      heure,
      table,
      client,
      plats,
      total,
      pourboire: tip,
      mode_paiement,
    })

    if (method === 'card') {
      ca               += total
      carte            += total
      pourboires_carte += tip
    } else if (method === 'cash') {
      ca   += total
      cash += total
      // Les pourboires cash ne passent pas par l'app (donnés directement au serveur).
    } else {
      perte += total
    }
  }

  return {
    rows,
    totaux: {
      nb_commandes: rows.length,
      ca,
      pourboires_carte,
      carte,
      cash,
      perte,
      couverts: rows.length,
    },
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Clôtures quotidiennes (migration 012)
// ─────────────────────────────────────────────────────────────────────────────

export type DailyClosure = {
  id: string
  business_date: string      // "2026-04-22"
  closed_at: string          // ISO
  card_collected: number
  cash_collected: number
  total_collected: number
  tips_total: number
  expected_revenue: number
  orders_count: number
  covers_count: number
  write_off_amount: number
  discrepancy: number
  is_balanced: boolean
  manager_notes: string | null
}

/** Dernières N clôtures archivées (ordre décroissant). */
export async function getRecentClosuresAction(
  restaurantId: string,
  limit = 14,
): Promise<DailyClosure[]> {
  if (!restaurantId) return []
  const admin = createAdminClient() as any

  const { data, error } = await admin
    .from('daily_closures')
    .select('id, business_date, closed_at, card_collected, cash_collected, total_collected, tips_total, expected_revenue, orders_count, covers_count, write_off_amount, discrepancy, is_balanced, manager_notes')
    .eq('restaurant_id', restaurantId)
    .order('business_date', { ascending: false })
    .limit(limit)

  if (error) return []
  return (data ?? []) as DailyClosure[]
}

/** Clôture du jour exact (si existe). */
export async function getClosureForDateAction(
  restaurantId: string,
  businessDate: string,
): Promise<DailyClosure | null> {
  if (!restaurantId) return null
  const admin = createAdminClient() as any
  const { data } = await admin
    .from('daily_closures')
    .select('id, business_date, closed_at, card_collected, cash_collected, total_collected, tips_total, expected_revenue, orders_count, covers_count, write_off_amount, discrepancy, is_balanced, manager_notes')
    .eq('restaurant_id', restaurantId)
    .eq('business_date', businessDate)
    .maybeSingle()
  return (data ?? null) as DailyClosure | null
}

/** Annotation manager sur une clôture (ex : "manque 50 MAD : casse assiette") */
export async function updateClosureNotesAction(
  closureId: string,
  notes: string,
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any
  const { error } = await admin
    .from('daily_closures')
    .update({ manager_notes: notes })
    .eq('id', closureId)
  if (error) return { error: error.message }
  return { success: true }
}

/** Liste paginée de toutes les clôtures (pour l'onglet Caisse). */
export async function getAllClosuresAction(
  restaurantId: string,
  offset = 0,
  limit = 30,
): Promise<DailyClosure[]> {
  if (!restaurantId) return []
  const admin = createAdminClient() as any
  const { data } = await admin
    .from('daily_closures')
    .select('id, business_date, closed_at, card_collected, cash_collected, total_collected, tips_total, expected_revenue, orders_count, covers_count, write_off_amount, discrepancy, is_balanced, manager_notes')
    .eq('restaurant_id', restaurantId)
    .order('business_date', { ascending: false })
    .range(offset, offset + limit - 1)
  return (data ?? []) as DailyClosure[]
}

/** Horaires + fuseau du restau (affichés dans l'onglet Caisse pour rappeler
    quand la clôture automatique se déclenche). */
export type RestaurantHours = {
  opening_time: string // "10:00"
  closing_time: string // "23:00"
  timezone: string     // "Africa/Casablanca"
  auto_closure_enabled: boolean
  last_auto_closure_at: string | null
}

export async function getRestaurantHoursAction(
  restaurantId: string,
): Promise<RestaurantHours | null> {
  if (!restaurantId) return null
  const admin = createAdminClient() as any
  const { data } = await admin
    .from('restaurants')
    .select('opening_time, closing_time, timezone, auto_closure_enabled, last_auto_closure_at')
    .eq('id', restaurantId)
    .maybeSingle()
  if (!data) return null
  return {
    opening_time: (data.opening_time || '10:00').slice(0, 5),
    closing_time: (data.closing_time || '23:00').slice(0, 5),
    timezone:     data.timezone || 'Africa/Casablanca',
    auto_closure_enabled: !!data.auto_closure_enabled,
    last_auto_closure_at: data.last_auto_closure_at ?? null,
  }
}
