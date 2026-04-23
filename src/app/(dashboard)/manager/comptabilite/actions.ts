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

// ─────────────────────────────────────────────────────────────────────────────
// Clôture MANUELLE par le manager (bouton "Clôturer maintenant")
// Le cron Vercel Hobby ne tourne qu'1x/jour à 03:00 UTC. Si le manager veut
// figer sa caisse tout de suite après fermeture (ex : 23h10), il passe par ici.
// ─────────────────────────────────────────────────────────────────────────────

const EPSILON = 5

function closesAfterMidnight(open: string, close: string): boolean {
  const [oh, om] = open.split(':').map(Number)
  const [ch, cm] = close.split(':').map(Number)
  return (ch * 60 + cm) <= (oh * 60 + om)
}

function nowInTz(tz: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date())
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    hour: parseInt(get('hour') || '0', 10),
    minute: parseInt(get('minute') || '0', 10),
  }
}

function prevDayStr(s: string) {
  const d = new Date(s + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}
function nextDayStr(s: string) {
  const d = new Date(s + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

function tzOffsetMin(tz: string, at: Date): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
  const parts = dtf.formatToParts(at)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0'
  const asUTC = Date.UTC(
    parseInt(get('year')), parseInt(get('month')) - 1, parseInt(get('day')),
    parseInt(get('hour')), parseInt(get('minute')), parseInt(get('second')),
  )
  return (asUTC - at.getTime()) / 60_000
}

function localToUTC(isoLocal: string, tz: string): Date {
  const approx = new Date(isoLocal + 'Z')
  const off = tzOffsetMin(tz, approx)
  return new Date(approx.getTime() - off * 60_000)
}

export type CloseServiceResult = {
  success?: boolean
  error?: string
  already_closed?: boolean
  business_date?: string
  orders_count?: number
  total_collected?: number
}

/**
 * Clôture manuelle du service courant pour un restaurant.
 * Appelée quand le manager clique "Clôturer maintenant" dans l'onglet Aujourd'hui.
 */
export async function closeCurrentServiceAction(
  restaurantId: string,
): Promise<CloseServiceResult> {
  if (!restaurantId) return { error: 'Restaurant introuvable' }
  const admin = createAdminClient() as any

  // Charge les horaires du restau
  const { data: resto, error: rErr } = await admin
    .from('restaurants')
    .select('id, opening_time, closing_time, timezone')
    .eq('id', restaurantId)
    .single()
  if (rErr || !resto) return { error: 'Impossible de charger les horaires' }

  const tz      = resto.timezone   || 'Africa/Casablanca'
  const opening = (resto.opening_time || '10:00').slice(0, 5)
  const closing = (resto.closing_time || '23:00').slice(0, 5)

  // Détermine la business_date du service courant
  const local = nowInTz(tz)
  const afterMidnight = closesAfterMidnight(opening, closing)
  let businessDate: string
  if (afterMidnight) {
    // Si on est avant closing_time en heure locale, on est dans la queue du service d'hier
    const [ch, cm] = closing.split(':').map(Number)
    const nowMin   = local.hour * 60 + local.minute
    const closeMin = ch * 60 + cm
    businessDate = (nowMin < closeMin) ? prevDayStr(local.date) : local.date
  } else {
    businessDate = local.date
  }

  // Déjà clôturé ?
  const { data: existing } = await admin
    .from('daily_closures')
    .select('id')
    .eq('restaurant_id', restaurantId)
    .eq('business_date', businessDate)
    .maybeSingle()
  if (existing) {
    return { already_closed: true, business_date: businessDate }
  }

  // Fenêtre UTC = [service_start, now]
  const [oh, om] = opening.split(':').map(Number)
  const startLocal = `${businessDate}T${String(oh).padStart(2, '0')}:${String(om).padStart(2, '0')}:00`
  const startUTC   = localToUTC(startLocal, tz)
  const endUTC     = new Date() // maintenant

  // Récupère les orders du service
  const { data: orders, error: oErr } = await admin
    .from('orders')
    .select('id, total_amount, tip_amount, payment_method, payment_status, session_id, created_at, status')
    .eq('restaurant_id', restaurantId)
    .gte('created_at', startUTC.toISOString())
    .lte('created_at', endUTC.toISOString())
  if (oErr) return { error: `Erreur DB : ${oErr.message}` }

  // Agrégation
  let card_collected = 0, cash_collected = 0
  let tips_card = 0, tips_cash = 0
  let expected_revenue = 0, write_off_amount = 0
  const sessionIds = new Set<string>()

  for (const o of (orders ?? []) as any[]) {
    const total = Number(o.total_amount ?? 0)
    const tip   = Number(o.tip_amount ?? 0)
    expected_revenue += total
    if (o.session_id) sessionIds.add(o.session_id)
    if (o.payment_status === 'paid') {
      if (o.payment_method === 'card')      { card_collected += total; tips_card += tip }
      else if (o.payment_method === 'cash') { cash_collected += total; tips_cash += tip }
      else                                   { write_off_amount += total }
    }
  }
  const total_collected = card_collected + cash_collected
  const discrepancy     = expected_revenue - total_collected - write_off_amount
  const is_balanced     = Math.abs(discrepancy) < EPSILON

  const snapshot = {
    orders: ((orders ?? []) as any[]).map((o) => ({
      id: o.id,
      total: Number(o.total_amount ?? 0),
      tip: Number(o.tip_amount ?? 0),
      method: o.payment_method,
      paid: o.payment_status === 'paid',
      status: o.status,
      created_at: o.created_at,
    })),
    tz, opening, closing,
    window: { from: startUTC.toISOString(), to: endUTC.toISOString() },
    triggered_by: 'manager_manual',
  }

  const { error: iErr } = await admin
    .from('daily_closures')
    .insert({
      restaurant_id:    restaurantId,
      business_date:    businessDate,
      card_collected,
      cash_collected,
      total_collected,
      tips_total:       tips_card + tips_cash,
      tips_card,
      tips_cash,
      expected_revenue,
      orders_count:     (orders ?? []).length,
      covers_count:     sessionIds.size,
      write_off_amount,
      discrepancy,
      is_balanced,
      snapshot_data:    snapshot,
    })
  if (iErr) return { error: `Insertion échouée : ${iErr.message}` }

  // Met à jour last_auto_closure_at
  await admin
    .from('restaurants')
    .update({ last_auto_closure_at: new Date().toISOString() })
    .eq('id', restaurantId)

  return {
    success: true,
    business_date: businessDate,
    orders_count: (orders ?? []).length,
    total_collected,
  }
}

/** Liste paginée de toutes les clôtures (pour l'onglet Historique). */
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
