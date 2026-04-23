'use server'

import { createAdminClient } from '@/lib/supabase/server'

const TVA_RATE = 0.10 // 10% au Maroc (restauration)

export type ComptaOrderRow = {
  id: string
  date: string              // "2026-04-19"
  heure: string             // "19:42"
  table: string             // "Table 3"
  client: string            // prénom client
  plats: string             // "×1 Tacos, ×2 Couscous"
  total_ttc: number         // total TTC (ce qui est affiché/payé)
  total_ht: number          // total HT (pré-calculé)
  tva: number               // montant TVA
  pourboire: number         // tip_amount en base
  mode_paiement: string     // "Carte" | "Cash" | "Perte" (si payment_method=null = write-off)
}

export type ComptaData = {
  rows: ComptaOrderRow[]
  totaux: {
    nb_commandes: number
    ca_ttc: number
    ca_ht: number
    tva: number
    pourboires: number         // total des pourboires (carte + cash)
    pourboires_carte: number   // pourboires encaissés par carte (redistribués équitablement)
    pourboires_cash: number    // pourboires cash (gardés par les serveurs directement)
    carte: number
    cash: number
    perte: number  // write-offs
    couverts: number // approximation = nb de commandes pour l'instant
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
      nb_commandes: 0,
      ca_ttc: 0,
      ca_ht: 0,
      tva: 0,
      pourboires: 0,
      pourboires_carte: 0,
      pourboires_cash: 0,
      carte: 0,
      cash: 0,
      perte: 0,
      couverts: 0,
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
  let ca_ttc = 0
  let pourboires = 0
  let pourboires_carte = 0
  let pourboires_cash = 0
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

    const mode_paiement =
      method === 'card' ? 'Carte'
      : method === 'cash' ? 'Cash'
      : 'Perte' // payment_method=null + paid = write-off (table libérée manuellement)

    // TVA 10% au Maroc — on considère que le prix affiché = TTC
    const total_ht = Math.round((total / (1 + TVA_RATE)) * 100) / 100
    const tva      = Math.round((total - total_ht) * 100) / 100

    rows.push({
      id: order.id,
      date,
      heure,
      table,
      client,
      plats,
      total_ttc: total,
      total_ht,
      tva,
      pourboire: tip,
      mode_paiement,
    })

    ca_ttc     += total
    pourboires += tip
    if (method === 'card') {
      carte += total
      pourboires_carte += tip  // pourboire encaissé par carte
    } else if (method === 'cash') {
      cash += total
      pourboires_cash += tip   // pourboire cash éventuel (normalement 0 dans la V1)
    } else {
      perte += total
    }
  }

  const ca_ht = Math.round((ca_ttc / (1 + TVA_RATE)) * 100) / 100
  const tva   = Math.round((ca_ttc - ca_ht) * 100) / 100

  return {
    rows,
    totaux: {
      nb_commandes: rows.length,
      ca_ttc,
      ca_ht,
      tva,
      pourboires,
      pourboires_carte,
      pourboires_cash,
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
