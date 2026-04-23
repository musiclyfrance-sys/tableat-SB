/**
 * /api/cron/daily-closure
 *
 * Cron Vercel — exécuté UNE FOIS PAR JOUR à 03:00 UTC (cf. vercel.json).
 * (Le plan Vercel Hobby limite les crons à 1 exécution par jour.)
 *
 * À 03:00 UTC = 04:00 heure locale Casablanca (hiver) / 05:00 (été), tous les
 * restaurants marocains ont terminé leur service (même ceux qui ferment à 02h).
 *
 * Fonctionnement :
 * ────────────────
 * Pour chaque restaurant avec auto_closure_enabled = true :
 *   a. On calcule la business_date = jour local d'hier (dans le fuseau du restau).
 *   b. On calcule l'instant UTC où le service s'est terminé (business_date +
 *      closing_time, +1 jour si le restau ferme après minuit).
 *   c. Si l'heure actuelle < fin de service + 5 min buffer → on skip (service
 *      pas encore fini, probablement un restau dans un fuseau "en avance").
 *   d. Si déjà clôturé pour cette business_date → skip (évite les doubles).
 *   e. Sinon : on agrège les orders de la fenêtre (service_start → service_end),
 *      on insère daily_closures, on met à jour restaurants.last_auto_closure_at.
 *
 * Business date :
 * ───────────────
 * La business_date = date locale du JOUR D'OUVERTURE du service.
 * - Restau ouvre lundi 10h, ferme lundi 23h → business_date = lundi
 * - Restau ouvre lundi 20h, ferme mardi 02h → business_date = lundi
 *
 * Sécurité :
 * ──────────
 * - Header obligatoire : Authorization: Bearer <CRON_SECRET>
 * - Vercel l'ajoute automatiquement pour ses crons.
 *
 * Réponse :
 * ─────────
 * { ok: true, processed: [ { restaurant, business_date, ... } ], skipped: [...] }
 */
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const runtime  = 'nodejs'
// Max 60s pour Vercel Hobby
export const maxDuration = 60

const EPSILON          = 5        // MAD — écart toléré pour considérer la caisse "OK"
const END_BUFFER_MS    = 5 * 60_000 // 5 min après closing pour laisser aux derniers paiements le temps de rentrer

// Helper : "now" formaté en YYYY-MM-DD et HH dans le fuseau donné
function nowInTimezone(tz: string): { date: string; hour: number; minute: number } {
  const d = new Date()
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(d)

  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const y  = get('year'); const m = get('month'); const dd = get('day')
  const h  = get('hour'); const mm = get('minute')
  return {
    date:   `${y}-${m}-${dd}`,
    hour:   parseInt(h || '0', 10),
    minute: parseInt(mm || '0', 10),
  }
}

// Décrémente un jour (YYYY-MM-DD → YYYY-MM-DD)
function prevDay(isoDate: string): string {
  const d = new Date(isoDate + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

// Incrémente un jour (YYYY-MM-DD → YYYY-MM-DD)
function nextDay(isoDate: string): string {
  const d = new Date(isoDate + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

// Offset d'un fuseau en minutes à un instant donné (Maroc +0 en hiver, +60 en été DST)
function getTimezoneOffsetMinutes(tz: string, at: Date): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
  const parts = dtf.formatToParts(at)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0'
  const asUTC = Date.UTC(
    parseInt(get('year')),
    parseInt(get('month')) - 1,
    parseInt(get('day')),
    parseInt(get('hour')),
    parseInt(get('minute')),
    parseInt(get('second')),
  )
  return (asUTC - at.getTime()) / 60_000
}

// Convertit un instant local (YYYY-MM-DDTHH:MM:00 dans le fuseau tz) vers un Date UTC
function localToUTC(isoLocal: string, tz: string): Date {
  const approx = new Date(isoLocal + 'Z')
  const offsetMin = getTimezoneOffsetMinutes(tz, approx)
  return new Date(approx.getTime() - offsetMin * 60_000)
}

function closesAfterMidnight(open: string, close: string): boolean {
  const [oh, om] = open.split(':').map(Number)
  const [ch, cm] = close.split(':').map(Number)
  return (ch * 60 + cm) <= (oh * 60 + om)
}

// Calcule la fenêtre UTC [service_start, service_end] pour une business_date donnée
function serviceWindowUTC(businessDate: string, opening: string, closing: string, tz: string) {
  const [oh, om] = opening.split(':').map(Number)
  const [ch, cm] = closing.split(':').map(Number)

  // service_start = business_date à opening_time local
  const startLocal = `${businessDate}T${String(oh).padStart(2, '0')}:${String(om).padStart(2, '0')}:00`
  const startUTC = localToUTC(startLocal, tz)

  // service_end = business_date (ou business_date+1 si after midnight) à closing_time local
  const endDateLocal = closesAfterMidnight(opening, closing) ? nextDay(businessDate) : businessDate
  const endLocal = `${endDateLocal}T${String(ch).padStart(2, '0')}:${String(cm).padStart(2, '0')}:00`
  const endUTC = localToUTC(endLocal, tz)

  return { startUTC, endUTC }
}

type ProcessedRow = {
  restaurant_id: string
  restaurant_name: string
  business_date: string
  orders_count: number
  covers_count: number
  card_collected: number
  cash_collected: number
  write_off_amount: number
  discrepancy: number
  is_balanced: boolean
}

type SkippedRow = {
  restaurant_id: string
  reason: string
}

export async function GET(req: NextRequest) {
  // ── 1. Auth ─────────────────────────────────────────────────────────────
  const authHeader = req.headers.get('authorization') ?? ''
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret) {
    const expected = `Bearer ${cronSecret}`
    if (authHeader !== expected) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
    }
  }

  const admin = createAdminClient() as any
  const now = new Date()

  // ── 2. Récupérer tous les restaurants actifs avec auto-clôture activée ──
  const { data: restaurants, error: rErr } = await admin
    .from('restaurants')
    .select('id, name, opening_time, closing_time, timezone, auto_closure_enabled, last_auto_closure_at')
    .eq('auto_closure_enabled', true)

  if (rErr) {
    return NextResponse.json({ ok: false, error: rErr.message }, { status: 500 })
  }

  const processed: ProcessedRow[] = []
  const skipped:   SkippedRow[]   = []

  for (const resto of (restaurants ?? []) as any[]) {
    const tz      = resto.timezone || 'Africa/Casablanca'
    const opening = (resto.opening_time || '10:00').slice(0, 5)
    const closing = (resto.closing_time || '23:00').slice(0, 5)

    // Recherche la business_date la plus récente dont le service est fini
    // (gère le cas où un restau ferme APRÈS l'heure du cron : ex. closing=04h, cron=03h UTC
    // → le service d'hier n'est pas encore fini, on remonte d'un jour)
    const local = nowInTimezone(tz)
    let businessDate = prevDay(local.date)
    let startUTC = new Date(0)
    let endUTC = new Date(0)
    let serviceEnded = false
    for (let attempt = 0; attempt < 2; attempt++) {
      const win = serviceWindowUTC(businessDate, opening, closing, tz)
      startUTC = win.startUTC
      endUTC = win.endUTC
      if (now.getTime() >= endUTC.getTime() + END_BUFFER_MS) {
        serviceEnded = true
        break
      }
      businessDate = prevDay(businessDate)
    }

    if (!serviceEnded) {
      skipped.push({
        restaurant_id: resto.id,
        reason: `Aucun service terminé récemment (closing ${closing} ${tz})`,
      })
      continue
    }

    // Déjà clôturé ?
    const { data: existing } = await admin
      .from('daily_closures')
      .select('id')
      .eq('restaurant_id', resto.id)
      .eq('business_date', businessDate)
      .maybeSingle()

    if (existing) {
      skipped.push({ restaurant_id: resto.id, reason: `Déjà clôturé le ${businessDate}` })
      continue
    }

    // ── 3. Récupérer les orders du service ─────────────────────────────────
    const { data: orders, error: oErr } = await admin
      .from('orders')
      .select('id, total_amount, tip_amount, payment_method, payment_status, session_id, created_at, table_id, status')
      .eq('restaurant_id', resto.id)
      .gte('created_at', startUTC.toISOString())
      .lte('created_at', endUTC.toISOString())

    if (oErr) {
      skipped.push({ restaurant_id: resto.id, reason: `DB error: ${oErr.message}` })
      continue
    }

    // ── 4. Agrégation ──────────────────────────────────────────────────────
    let card_collected   = 0
    let cash_collected   = 0
    let tips_card        = 0
    let tips_cash        = 0
    let expected_revenue = 0
    let write_off_amount = 0
    const sessionIds = new Set<string>()

    for (const o of (orders ?? []) as any[]) {
      const total = Number(o.total_amount ?? 0)
      const tip   = Number(o.tip_amount ?? 0)

      expected_revenue += total
      if (o.session_id) sessionIds.add(o.session_id)

      if (o.payment_status === 'paid') {
        if (o.payment_method === 'card') { card_collected += total; tips_card += tip }
        else if (o.payment_method === 'cash') { cash_collected += total; tips_cash += tip }
        else {
          // payment_method=null + paid = write-off (table libérée manuellement)
          write_off_amount += total
        }
      }
    }

    const total_collected = card_collected + cash_collected
    const discrepancy     = expected_revenue - total_collected - write_off_amount
    const is_balanced     = Math.abs(discrepancy) < EPSILON

    // ── 5. Insert daily_closures ───────────────────────────────────────────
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
    }

    const { error: iErr } = await admin
      .from('daily_closures')
      .insert({
        restaurant_id:    resto.id,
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

    if (iErr) {
      skipped.push({ restaurant_id: resto.id, reason: `Insert failed: ${iErr.message}` })
      continue
    }

    // Met à jour last_auto_closure_at pour l'UI
    await admin
      .from('restaurants')
      .update({ last_auto_closure_at: new Date().toISOString() })
      .eq('id', resto.id)

    processed.push({
      restaurant_id:   resto.id,
      restaurant_name: resto.name,
      business_date:   businessDate,
      orders_count:    (orders ?? []).length,
      covers_count:    sessionIds.size,
      card_collected,
      cash_collected,
      write_off_amount,
      discrepancy,
      is_balanced,
    })
  }

  return NextResponse.json({
    ok: true,
    ran_at: new Date().toISOString(),
    processed,
    skipped,
  })
}
