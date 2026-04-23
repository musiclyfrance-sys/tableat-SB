/**
 * /api/cron/daily-closure
 *
 * Cron Vercel — exécuté toutes les heures (cf. vercel.json).
 *
 * Fonctionnement :
 * ────────────────
 * 1. Pour chaque restaurant avec auto_closure_enabled = true :
 *    a. Convertit "maintenant" dans le fuseau du restaurant.
 *    b. Si l'heure actuelle est dans la même heure que closing_time → déclenche.
 *       (tolérance 0..59 min : on exécute à l'heure pile où se situe closing_time.)
 *    c. Vérifie qu'aucune clôture n'existe pour la "business_date" du service.
 *    d. Calcule les totaux à partir des orders du service et insère daily_closures.
 *
 * Business date :
 * ───────────────
 * - Si closing_time > opening_time (ex : 10h → 23h) :
 *     business_date = date locale du jour même.
 * - Si closing_time <= opening_time (ex : 20h → 02h, le restau ferme après minuit) :
 *     business_date = jour local précédent si la clôture tourne après minuit,
 *     sinon jour local du jour.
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

const EPSILON = 5 // MAD — écart toléré pour considérer la caisse "OK"

// Helper : "now" formaté en YYYY-MM-DD et HH dans le fuseau donné
function nowInTimezone(tz: string): { date: string; hour: number; minute: number } {
  const d = new Date()
  // Intl.DateTimeFormat gère les fuseaux IANA proprement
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

// Decrémente un jour (YYYY-MM-DD → YYYY-MM-DD)
function prevDay(isoDate: string): string {
  const d = new Date(isoDate + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

// Range UTC pour couvrir une business_date locale donnée.
// On prend large : depuis "business_date 00:00 local" jusqu'à "business_date+1 closing_time local".
// Puis on filtre côté Supabase avec des bornes timestamptz (= UTC en base).
function businessDateRangeUTC(businessDate: string, closingTime: string, tz: string) {
  // Début service = 03:00 local pour couvrir les restos qui ouvrent tôt (marge sécurité : couvre les late orders)
  // On prend 24h avant le closing pour éviter de rater une commande longue
  const closingHour = parseInt(closingTime.split(':')[0] || '23', 10)
  const closingMin  = parseInt(closingTime.split(':')[1] || '00', 10)

  // Fabrique une date locale TZ : businessDate + closingTime
  const localStr = `${businessDate}T${String(closingHour).padStart(2, '0')}:${String(closingMin).padStart(2, '0')}:00`
  // On convertit de "local dans TZ" vers UTC en testant quelle date UTC correspond à cette heure locale
  // Méthode simple : crée une date UTC à localStr puis compense via Intl
  const approx = new Date(localStr + 'Z')
  const offsetMin = getTimezoneOffsetMinutes(tz, approx)
  const closeUTC = new Date(approx.getTime() - offsetMin * 60_000)

  // Début = 24h avant la fermeture
  const startUTC = new Date(closeUTC.getTime() - 24 * 60 * 60_000)
  return { startUTC, closeUTC }
}

// Offset d'un fuseau en minutes à un instant donné (Moscou +180 etc.)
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

function closesAfterMidnight(open: string, close: string): boolean {
  const [oh, om] = open.split(':').map(Number)
  const [ch, cm] = close.split(':').map(Number)
  return (ch * 60 + cm) <= (oh * 60 + om)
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
  // Si pas de CRON_SECRET configuré, on n'autorise que Vercel (via son header interne)
  // Pour simplifier : on exige le bearer token si CRON_SECRET est set, sinon on laisse passer.
  if (cronSecret) {
    const expected = `Bearer ${cronSecret}`
    if (authHeader !== expected) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
    }
  }

  const admin = createAdminClient() as any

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
    const tz = resto.timezone || 'Africa/Casablanca'
    const opening = (resto.opening_time || '10:00').slice(0, 5)
    const closing = (resto.closing_time || '23:00').slice(0, 5)
    const [closeHour] = closing.split(':').map(Number)

    const local = nowInTimezone(tz)

    // On exécute UNIQUEMENT dans l'heure pile de closing_time (ex : 23:00-23:59)
    if (local.hour !== closeHour) {
      skipped.push({ restaurant_id: resto.id, reason: `Heure locale ${local.hour}h ≠ ${closeHour}h (fermeture)` })
      continue
    }

    // Si le restau ferme après minuit, business_date = jour précédent (le service de la veille)
    const businessDate = closesAfterMidnight(opening, closing)
      ? prevDay(local.date)
      : local.date

    // Déjà clôturé aujourd'hui ?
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

    // ── 3. Fenêtre UTC pour récupérer les orders du service ────────────────
    const { startUTC, closeUTC } = businessDateRangeUTC(businessDate, closing, tz)

    const { data: orders, error: oErr } = await admin
      .from('orders')
      .select('id, total_amount, tip_amount, payment_method, payment_status, session_id, created_at, table_id, status')
      .eq('restaurant_id', resto.id)
      .gte('created_at', startUTC.toISOString())
      .lte('created_at', closeUTC.toISOString())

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
      window: { from: startUTC.toISOString(), to: closeUTC.toISOString() },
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
