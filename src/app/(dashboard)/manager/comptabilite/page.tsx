'use client'
import { useState, useEffect, useCallback } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'
import { useRestaurant } from '@/hooks/useRestaurant'
import {
  getComptabiliteDataAction,
  getRecentClosuresAction,
  getClosureForDateAction,
  getAllClosuresAction,
  closeCurrentServiceAction,
  type ComptaData,
  type ComptaOrderRow,
  type DailyClosure,
} from './actions'

// ────────────────────────────────────────────────────────────────────────────
// Comptabilité — 3 onglets clairs pour le manager :
//
//   1. "Aujourd'hui"  : service en cours (live) + bouton "Clôturer maintenant"
//                       pour figer la caisse sans attendre le cron de nuit.
//   2. "Historique"   : liste chronologique de toutes les clôtures passées.
//                       Clic sur une ligne = détail + export PDF.
//   3. "Comptabilité" : exports CSV/PDF par période (fiscalité, expert-comptable).
//
// Principes V1 :
//   - Les pourboires sont uniquement par carte (R6 = redistribués aux serveurs).
//     Ils sont affichés à part des revenus du restaurant pour bien rappeler
//     qu'ils ne lui appartiennent pas.
//   - La TVA collectée (10% Maroc) est à reverser à la DGI. Un tooltip
//     l'explique à côté du chiffre.
//   - Les "pertes" (tables libérées sans paiement) n'apparaissent qu'UNE fois
//     sur la page — dans la clôture archivée du jour où elles ont eu lieu.
// ────────────────────────────────────────────────────────────────────────────

type Tab = 'today' | 'history' | 'exports'

export default function ComptabilitePage() {
  const { restaurant } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''
  const [tab, setTab] = useState<Tab>('today')

  const TABS: { key: Tab; label: string; sub: string }[] = [
    { key: 'today',    label: "Aujourd'hui",  sub: 'service en cours' },
    { key: 'history',  label: 'Historique',   sub: 'clôtures passées' },
    { key: 'exports',  label: 'Comptabilité', sub: 'exports & filtres' },
  ]

  return (
    <div className="flex flex-col min-h-full">
      <Header title="Comptabilité" subtitle="Rapport de caisse, TVA et exports" />

      <div className="px-4 md:px-8 pt-6">
        {/* Tabs */}
        <div className="inline-flex gap-1 bg-white rounded-2xl p-1 border border-[#F0F1F3] w-full max-w-2xl">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                'flex-1 px-3 md:px-4 py-2.5 rounded-xl text-sm font-semibold transition-all',
                tab === t.key
                  ? 'bg-[#111828] text-white shadow-sm'
                  : 'text-[#99A1AF] hover:text-[#111828]',
              )}
            >
              <span className="block">{t.label}</span>
              <span className={cn(
                'block text-[10px] font-normal mt-0.5',
                tab === t.key ? 'text-white/60' : 'text-[#99A1AF]/70',
              )}>{t.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'today'   && <TodayView   restaurantId={restaurantId} restaurantName={restaurant?.name} />}
      {tab === 'history' && <HistoryView restaurantId={restaurantId} restaurantName={restaurant?.name} />}
      {tab === 'exports' && <ExportsView restaurantId={restaurantId} restaurantName={restaurant?.name} />}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// ONGLET 1 — "AUJOURD'HUI" : service en cours
// ════════════════════════════════════════════════════════════════════════════

function TodayView({ restaurantId, restaurantName }: { restaurantId: string; restaurantName?: string }) {
  const todayStr = toInputDate(new Date())
  const [data, setData] = useState<ComptaData | null>(null)
  const [closureToday, setClosureToday] = useState<DailyClosure | null>(null)
  const [loading, setLoading] = useState(true)
  const [autoRefreshAt, setAutoRefreshAt] = useState<Date>(new Date())
  const [closing, setClosing] = useState(false)
  const [closeResult, setCloseResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)

  const fetchAll = useCallback(async () => {
    if (!restaurantId) return
    setLoading(true)
    const [compta, todayClosure] = await Promise.all([
      getComptabiliteDataAction(restaurantId, todayStr, todayStr),
      getClosureForDateAction(restaurantId, todayStr),
    ])
    setData(compta)
    setClosureToday(todayClosure)
    setLoading(false)
    setAutoRefreshAt(new Date())
  }, [restaurantId, todayStr])

  useEffect(() => { fetchAll() }, [fetchAll])
  useEffect(() => {
    const id = setInterval(fetchAll, 60000)
    return () => clearInterval(id)
  }, [fetchAll])

  const totals = data?.totaux ?? emptyTotals()

  // Quand le service est clôturé, on affiche les chiffres de la clôture (figés)
  const isClosedToday = !!closureToday
  const displayedTotals = closureToday ? {
    nb_commandes: closureToday.orders_count,
    ca_ttc:       closureToday.total_collected + closureToday.write_off_amount,
    ca_ht:        (closureToday.total_collected + closureToday.write_off_amount) / 1.10,
    tva:          (closureToday.total_collected + closureToday.write_off_amount) - ((closureToday.total_collected + closureToday.write_off_amount) / 1.10),
    pourboires:       closureToday.tips_total,
    pourboires_carte: closureToday.tips_total,
    pourboires_cash:  0,
    carte:   closureToday.card_collected,
    cash:    closureToday.cash_collected,
    perte:   closureToday.write_off_amount,
    couverts: closureToday.covers_count,
  } : totals

  // KPIs principaux : revenus du restaurant (hors pourboires qui ne lui appartiennent pas)
  const kpisRevenu = [
    { label: 'Commandes',       value: String(displayedTotals.nb_commandes), sub: `${displayedTotals.couverts} couverts`, emoji: '🧾' },
    { label: "Chiffre d'affaires", value: formatPrice(displayedTotals.ca_ttc), sub: `TTC · HT ${formatPrice(displayedTotals.ca_ht)}`, emoji: '💰' },
    { label: 'Encaissé carte',  value: formatPrice(displayedTotals.carte), sub: pct(displayedTotals.carte, displayedTotals.ca_ttc) + '%', emoji: '💳' },
    { label: 'Encaissé cash',   value: formatPrice(displayedTotals.cash), sub: pct(displayedTotals.cash, displayedTotals.ca_ttc) + '%', emoji: '💵' },
  ]

  const handleManualClose = async () => {
    setClosing(true)
    setCloseResult(null)
    const res = await closeCurrentServiceAction(restaurantId)
    setClosing(false)
    setShowConfirm(false)
    if (res.success) {
      setCloseResult({ ok: true, message: `Service clôturé ! ${res.orders_count} commandes, ${formatPrice(res.total_collected ?? 0)} encaissés.` })
      fetchAll()
    } else if (res.already_closed) {
      setCloseResult({ ok: false, message: 'Ce service est déjà clôturé.' })
      fetchAll()
    } else {
      setCloseResult({ ok: false, message: res.error ?? 'Erreur inconnue' })
    }
    // auto-hide après 6s
    setTimeout(() => setCloseResult(null), 6000)
  }

  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-6">
      {/* Bannière statut */}
      <ClosureStatusCard closureToday={closureToday} autoRefreshAt={autoRefreshAt} loading={loading} />

      {/* Toast confirmation clôture */}
      {closeResult && (
        <div className={cn(
          'rounded-2xl px-5 py-4 border-2 flex items-start gap-3',
          closeResult.ok ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200',
        )}>
          <span className="text-xl">{closeResult.ok ? '✅' : '⚠️'}</span>
          <p className={cn('text-sm font-semibold', closeResult.ok ? 'text-green-800' : 'text-amber-800')}>
            {closeResult.message}
          </p>
        </div>
      )}

      {/* KPIs revenu */}
      <div>
        <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-3">
          {isClosedToday ? `Journée du ${formatDateLong(todayStr)} — clôturée` : `Journée du ${formatDateLong(todayStr)} — en cours`}
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {kpisRevenu.map((k) => (
            <div key={k.label} className="bg-white rounded-2xl px-4 py-4 border border-[#F7F8FA]">
              <div className="flex items-start justify-between mb-1.5">
                <p className="text-xs text-[#99A1AF] font-medium">{k.label}</p>
                <span className="text-base">{k.emoji}</span>
              </div>
              {loading ? (
                <div className="h-7 w-20 bg-[#F7F8FA] rounded animate-pulse" />
              ) : (
                <p className="text-lg font-black text-[#111828]">{k.value}</p>
              )}
              <p className="text-[11px] mt-1 text-[#99A1AF]">{k.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Bloc TVA + Pourboires — séparés des revenus car ils ne sont PAS de l'argent qui reste au restaurant */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* TVA à reverser à la DGI */}
        <div className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base">🏛️</span>
            <p className="text-xs text-[#99A1AF] font-semibold uppercase tracking-wider">TVA collectée (10%)</p>
            <Tooltip text="La TVA (10% sur la restauration au Maroc) est incluse dans tes prix TTC. Ce montant appartient à l'État — tu le reverses à la Direction Générale des Impôts (DGI) chaque mois/trimestre. Tu peux déduire la TVA que tu as payée sur tes achats (matières premières, loyer, etc.) : c'est la TVA déductible. Net à payer = TVA collectée – TVA déductible." />
          </div>
          {loading ? <div className="h-8 w-32 bg-[#F7F8FA] rounded animate-pulse" /> : (
            <>
              <p className="text-xl font-black text-[#111828]">{formatPrice(displayedTotals.tva)}</p>
              <p className="text-[11px] mt-1 text-[#99A1AF] leading-relaxed">À reverser à la DGI (n'appartient pas au restaurant)</p>
            </>
          )}
        </div>

        {/* Pourboires à redistribuer */}
        <div className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base">🤝</span>
            <p className="text-xs text-[#99A1AF] font-semibold uppercase tracking-wider">Pourboires carte</p>
            <Tooltip text="Les pourboires laissés par carte via Tableat n'appartiennent pas au restaurant — ils sont à reverser équitablement aux serveurs à la fin du service ou du mois (selon ton organisation). Les pourboires en cash sont donnés directement aux serveurs et ne passent pas par l'app." />
          </div>
          {loading ? <div className="h-8 w-32 bg-[#F7F8FA] rounded animate-pulse" /> : (
            <>
              <p className="text-xl font-black text-[#C84B31]">{formatPrice(displayedTotals.pourboires_carte)}</p>
              <p className="text-[11px] mt-1 text-[#99A1AF] leading-relaxed">À reverser aux serveurs</p>
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        {!isClosedToday && (
          <button
            onClick={() => setShowConfirm(true)}
            disabled={loading || closing}
            className="px-5 py-3 rounded-xl bg-[#111828] text-white text-sm font-bold hover:bg-[#111828]/90 active:scale-[0.98] transition-all flex items-center gap-2 shadow-md"
          >
            <span className="text-lg">🔒</span>
            Clôturer le service maintenant
          </button>
        )}
        <button
          onClick={fetchAll}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#F0F1F3] text-sm font-semibold text-[#111828] hover:bg-[#F7F8FA] active:scale-[0.98] transition-all flex items-center gap-2"
        >
          <svg className={cn('w-4 h-4', loading && 'animate-spin')} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Rafraîchir
        </button>
      </div>

      {/* Rappel info */}
      <div className="bg-[#F7F8FA] rounded-xl px-4 py-3 text-xs text-[#99A1AF] leading-relaxed">
        💡 Si tu ne cliques pas sur «&nbsp;Clôturer maintenant&nbsp;», la clôture se fait automatiquement chaque nuit (vers 04h-05h heure Maroc). Tu retrouveras alors ton rapport dans l&apos;onglet <strong>Historique</strong>.
      </div>

      {/* Modale confirm */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4" onClick={() => !closing && setShowConfirm(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-bold text-[#111828] mb-2">Clôturer le service maintenant ?</p>
            <p className="text-sm text-[#99A1AF] leading-relaxed mb-5">
              Le rapport de caisse du jour ({formatDateLong(todayStr)}) va être figé avec les {displayedTotals.nb_commandes} commandes encaissées jusqu&apos;à présent. Cette action est irréversible.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={closing}
                className="flex-1 py-3 rounded-xl border border-[#F0F1F3] text-sm font-semibold text-[#99A1AF] hover:bg-[#F7F8FA]"
              >
                Annuler
              </button>
              <button
                onClick={handleManualClose}
                disabled={closing}
                className="flex-1 py-3 rounded-xl bg-[#111828] text-white text-sm font-bold hover:bg-[#111828]/90 disabled:opacity-60"
              >
                {closing ? 'Clôture…' : 'Confirmer la clôture'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// ONGLET 2 — "HISTORIQUE" : liste des clôtures passées
// ════════════════════════════════════════════════════════════════════════════

function HistoryView({ restaurantId, restaurantName }: { restaurantId: string; restaurantName?: string }) {
  const [closures, setClosures] = useState<DailyClosure[]>([])
  const [loading, setLoading] = useState(true)
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [selected, setSelected] = useState<DailyClosure | null>(null)
  const PAGE = 30

  const fetchPage = useCallback(async (reset = false) => {
    if (!restaurantId) return
    setLoading(true)
    const data = await getAllClosuresAction(restaurantId, reset ? 0 : offset, PAGE)
    if (reset) {
      setClosures(data)
      setOffset(data.length)
    } else {
      setClosures((prev) => [...prev, ...data])
      setOffset((prev) => prev + data.length)
    }
    setHasMore(data.length === PAGE)
    setLoading(false)
  }, [restaurantId, offset])

  useEffect(() => { if (restaurantId) fetchPage(true) /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [restaurantId])

  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-6">
      <div className="bg-white rounded-2xl border border-[#F7F8FA]">
        <div className="px-5 py-4 border-b border-[#F7F8FA]">
          <p className="text-sm font-bold text-[#111828]">Toutes les clôtures passées</p>
          <p className="text-xs text-[#99A1AF] mt-0.5">Chaque ligne = un service clôturé. Clique pour voir le détail ou télécharger le PDF.</p>
        </div>

        {loading && closures.length === 0 ? (
          <div className="p-10 text-center">
            <div className="inline-block h-8 w-8 border-2 border-[#C84B31] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : closures.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-[#99A1AF] text-sm">Aucune clôture enregistrée pour l&apos;instant.</p>
            <p className="text-[11px] text-[#99A1AF]/80 mt-2 max-w-md mx-auto leading-relaxed">
              Les clôtures apparaissent ici automatiquement chaque matin (vers 04h-05h), ou dès que tu cliques sur
              <strong className="text-[#111828]"> «&nbsp;Clôturer maintenant&nbsp;»</strong> dans l&apos;onglet Aujourd&apos;hui.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F7F8FA]">
                  <tr className="text-[#99A1AF] text-[11px] font-bold uppercase tracking-wider">
                    <th className="px-5 py-3 text-left">Date</th>
                    <th className="px-5 py-3 text-right">Total encaissé</th>
                    <th className="px-5 py-3 text-right">Carte</th>
                    <th className="px-5 py-3 text-right">Cash</th>
                    <th className="px-5 py-3 text-right">Pourboires</th>
                    <th className="px-5 py-3 text-right">Pertes</th>
                    <th className="px-5 py-3 text-center">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F7F8FA]">
                  {closures.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className="hover:bg-[#F7F8FA]/60 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3 text-[#111828] font-medium">
                        {formatDateLong(c.business_date)}
                        <span className="block text-[11px] text-[#99A1AF] mt-0.5">
                          {c.orders_count} cmd · {c.covers_count} couv.
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right text-[#111828] font-bold">{formatPrice(c.total_collected)}</td>
                      <td className="px-5 py-3 text-right text-[#99A1AF]">{formatPrice(c.card_collected)}</td>
                      <td className="px-5 py-3 text-right text-[#99A1AF]">{formatPrice(c.cash_collected)}</td>
                      <td className="px-5 py-3 text-right text-[#99A1AF]">{formatPrice(c.tips_total)}</td>
                      <td className={cn('px-5 py-3 text-right', c.write_off_amount > 0 ? 'text-red-600 font-medium' : 'text-[#99A1AF]')}>
                        {c.write_off_amount > 0 ? formatPrice(c.write_off_amount) : '—'}
                      </td>
                      <td className="px-5 py-3 text-center">
                        {c.is_balanced ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">✓ OK</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">⚠ Anomalie</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hasMore && (
              <div className="px-5 py-4 border-t border-[#F7F8FA] text-center">
                <button
                  onClick={() => fetchPage(false)}
                  disabled={loading}
                  className="text-sm font-semibold text-[#C84B31] hover:underline"
                >
                  {loading ? 'Chargement…' : 'Voir plus de clôtures'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {selected && (
        <ClosureDetailModal
          closure={selected}
          restaurantName={restaurantName ?? 'Restaurant'}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// ONGLET 3 — "COMPTABILITÉ & EXPORTS" : filtres par période + CSV/PDF
// ════════════════════════════════════════════════════════════════════════════

type Shortcut = { label: string; days: number }
const SHORTCUTS: Shortcut[] = [
  { label: "Aujourd'hui", days: 0 },
  { label: 'Hier', days: 1 },
  { label: '7 jours', days: 7 },
  { label: '30 jours', days: 30 },
  { label: 'Ce mois', days: -1 },
]

function ExportsView({ restaurantId, restaurantName }: { restaurantId: string; restaurantName?: string }) {
  const today = new Date()
  const defaultFrom = new Date(); defaultFrom.setDate(today.getDate() - 6)

  const [from, setFrom] = useState<Date>(defaultFrom)
  const [to, setTo]     = useState<Date>(today)
  const [activeShortcut, setActiveShortcut] = useState<string>('7 jours')
  const [methodFilter, setMethodFilter] = useState<'tous' | 'Carte' | 'Cash' | 'Perte'>('tous')
  const [data, setData] = useState<ComptaData | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchData = useCallback(async () => {
    if (!restaurantId) return
    setLoading(true)
    const result = await getComptabiliteDataAction(restaurantId, toInputDate(from), toInputDate(to))
    setData(result)
    setLoading(false)
  }, [restaurantId, from, to])

  useEffect(() => { fetchData() }, [fetchData])

  const applyShortcut = (sc: Shortcut) => {
    const end = new Date()
    let start: Date
    if (sc.label === "Aujourd'hui") {
      start = new Date()
    } else if (sc.label === 'Hier') {
      start = new Date(); start.setDate(end.getDate() - 1)
      end.setDate(end.getDate() - 1)
    } else if (sc.label === 'Ce mois') {
      start = new Date(end.getFullYear(), end.getMonth(), 1)
    } else {
      start = new Date(); start.setDate(end.getDate() - (sc.days - 1))
    }
    setFrom(start); setTo(end)
    setActiveShortcut(sc.label)
  }

  const totals = data?.totaux ?? emptyTotals()
  const filteredRows = (data?.rows ?? []).filter(
    (r) => methodFilter === 'tous' || r.mode_paiement === methodFilter,
  )

  const exportCSV = () => {
    const headers = ['Date', 'Heure', 'Table', 'Client', 'Plats', 'Total HT', 'TVA 10%', 'Total TTC', 'Pourboire carte', 'Paiement']
    const csvRows = [
      headers.join(';'),
      ...filteredRows.map((r) => [
        r.date, r.heure, r.table, r.client,
        `"${r.plats.replace(/"/g, '""')}"`,
        r.total_ht.toFixed(2), r.tva.toFixed(2), r.total_ttc.toFixed(2),
        r.pourboire.toFixed(2), r.mode_paiement,
      ].join(';')),
      '',
      `TOTAL;;;;;${totals.ca_ht.toFixed(2)};${totals.tva.toFixed(2)};${totals.ca_ttc.toFixed(2)};${totals.pourboires_carte.toFixed(2)};`,
      '',
      `Pourboires carte a reverser aux serveurs;;;;;;;;;${totals.pourboires_carte.toFixed(2)} MAD`,
      `Pertes (tables liberees sans paiement);;;;;;;;;${totals.perte.toFixed(2)} MAD`,
      `TVA a reverser a la DGI;;;;;;;;;${totals.tva.toFixed(2)} MAD`,
    ]
    const csv = '\ufeff' + csvRows.join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `comptabilite_${toInputDate(from)}_au_${toInputDate(to)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportPDF = async () => {
    const jspdfModule     = await import('jspdf')
    const autotableModule = await import('jspdf-autotable')
    const jsPDF     = jspdfModule.default
    const autoTable = autotableModule.default

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const restoName = restaurantName ?? 'Restaurant'

    doc.setFontSize(16); doc.setFont('helvetica', 'bold')
    doc.text(`Rapport de comptabilite - ${restoName}`, 14, 15)

    doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.setTextColor(120)
    doc.text(`Du ${from.toLocaleDateString('fr-FR')} au ${to.toLocaleDateString('fr-FR')}`, 14, 22)

    doc.setTextColor(0); doc.setFont('helvetica', 'bold'); doc.setFontSize(11)
    doc.text('Resume', 14, 32)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9)
    const resumeLines = [
      `Nombre de commandes : ${totals.nb_commandes}`,
      `Chiffre d'affaires TTC : ${totals.ca_ttc.toFixed(2)} MAD`,
      `Chiffre d'affaires HT : ${totals.ca_ht.toFixed(2)} MAD`,
      `TVA collectee (10%) - a reverser a la DGI : ${totals.tva.toFixed(2)} MAD`,
      `Encaisse par carte : ${totals.carte.toFixed(2)} MAD`,
      `Encaisse en cash : ${totals.cash.toFixed(2)} MAD`,
      `Pourboires carte (a reverser aux serveurs) : ${totals.pourboires_carte.toFixed(2)} MAD`,
      `Pertes : ${totals.perte.toFixed(2)} MAD`,
    ]
    resumeLines.forEach((line, i) => doc.text(line, 14, 38 + i * 5))

    autoTable(doc, {
      startY: 85,
      head: [['Date', 'Heure', 'Table', 'Client', 'Plats', 'HT', 'TVA', 'TTC', 'Pourboire', 'Paiement']],
      body: filteredRows.map((r) => [
        r.date, r.heure, r.table, r.client,
        r.plats.length > 35 ? r.plats.slice(0, 32) + '...' : r.plats,
        r.total_ht.toFixed(2), r.tva.toFixed(2), r.total_ttc.toFixed(2),
        r.pourboire.toFixed(2), r.mode_paiement,
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [200, 75, 49], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [247, 248, 250] },
    })

    const finalY = (doc as any).lastAutoTable?.finalY ?? 85
    doc.setFontSize(8); doc.setTextColor(150)
    doc.text(
      `Genere par Tableat le ${new Date().toLocaleDateString('fr-FR')} a ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
      14, finalY + 10,
    )

    doc.save(`comptabilite_${toInputDate(from)}_au_${toInputDate(to)}.pdf`)
  }

  // KPIs séparés : revenus vs obligations
  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-6">
      {/* Sélecteur période */}
      <div className="bg-white rounded-2xl border border-[#F7F8FA] p-5">
        <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-4">Période</p>
        <div className="flex items-center gap-2 flex-wrap mb-4">
          {SHORTCUTS.map((sc) => (
            <button key={sc.label} onClick={() => applyShortcut(sc)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                activeShortcut === sc.label
                  ? 'bg-[#111828] text-white'
                  : 'bg-[#F7F8FA] text-[#99A1AF] hover:text-[#111828] hover:bg-[#99A1AF]/10',
              )}>
              {sc.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#99A1AF] whitespace-nowrap">Du</label>
            <input type="date" value={toInputDate(from)} max={toInputDate(to)}
              onChange={(e) => { setFrom(fromInputDate(e.target.value)); setActiveShortcut('') }}
              className="px-3 py-2 text-sm text-[#111828] border border-[#99A1AF]/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-[#F7F8FA]" />
          </div>
          <span className="text-[#99A1AF] text-sm">→</span>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#99A1AF] whitespace-nowrap">Au</label>
            <input type="date" value={toInputDate(to)} min={toInputDate(from)} max={toInputDate(today)}
              onChange={(e) => { setTo(fromInputDate(e.target.value)); setActiveShortcut('') }}
              className="px-3 py-2 text-sm text-[#111828] border border-[#99A1AF]/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-[#F7F8FA]" />
          </div>
        </div>
      </div>

      {/* KPIs revenus */}
      <div>
        <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-3">Revenus du restaurant</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="CA TTC" value={formatPrice(totals.ca_ttc)} sub={`${totals.nb_commandes} cmd`} emoji="💰" loading={loading} />
          <KpiCard label="CA HT"  value={formatPrice(totals.ca_ht)}  sub="hors taxes" emoji="📊" loading={loading} />
          <KpiCard label="Encaissé carte" value={formatPrice(totals.carte)} sub={pct(totals.carte, totals.ca_ttc) + '%'} emoji="💳" loading={loading} />
          <KpiCard label="Encaissé cash"  value={formatPrice(totals.cash)}  sub={pct(totals.cash, totals.ca_ttc) + '%'} emoji="💵" loading={loading} />
        </div>
      </div>

      {/* Bloc obligations : TVA + pourboires + pertes */}
      <div>
        <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-3">À reverser / dont tu n&apos;es que dépositaire</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base">🏛️</span>
              <p className="text-xs text-[#99A1AF] font-semibold uppercase tracking-wider">TVA à reverser à la DGI</p>
              <Tooltip text="TVA 10% sur restauration au Maroc. Tu la reverses à la DGI chaque mois/trimestre, déduction faite de la TVA que tu as payée sur tes achats." />
            </div>
            {loading ? <div className="h-8 w-32 bg-[#F7F8FA] rounded animate-pulse" /> : (
              <p className="text-xl font-black text-[#111828]">{formatPrice(totals.tva)}</p>
            )}
          </div>
          <div className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base">🤝</span>
              <p className="text-xs text-[#99A1AF] font-semibold uppercase tracking-wider">Pourboires serveurs</p>
              <Tooltip text="Pourboires laissés par carte via Tableat. À reverser équitablement aux serveurs selon ton organisation." />
            </div>
            {loading ? <div className="h-8 w-32 bg-[#F7F8FA] rounded animate-pulse" /> : (
              <p className="text-xl font-black text-[#C84B31]">{formatPrice(totals.pourboires_carte)}</p>
            )}
          </div>
          <div className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base">💸</span>
              <p className="text-xs text-[#99A1AF] font-semibold uppercase tracking-wider">Pertes</p>
              <Tooltip text="Tables libérées manuellement sans paiement (client parti sans régler). Ces montants sont perdus pour le restaurant." />
            </div>
            {loading ? <div className="h-8 w-32 bg-[#F7F8FA] rounded animate-pulse" /> : (
              <p className={cn('text-xl font-black', totals.perte > 0 ? 'text-red-600' : 'text-[#111828]')}>{formatPrice(totals.perte)}</p>
            )}
          </div>
        </div>
      </div>

      {/* Export + filtre */}
      <div className="bg-white rounded-2xl border border-[#F7F8FA] p-5 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-xs font-semibold text-[#99A1AF] whitespace-nowrap">Filtrer par paiement</label>
          <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value as any)}
            className="px-3 py-2 text-sm text-[#111828] border border-[#99A1AF]/20 rounded-xl bg-[#F7F8FA] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30">
            <option value="tous">Tous</option>
            <option value="Carte">Carte</option>
            <option value="Cash">Cash</option>
            <option value="Perte">Pertes</option>
          </select>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={exportCSV} disabled={loading || filteredRows.length === 0}
            className={cn(
              'px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2',
              filteredRows.length === 0
                ? 'bg-[#F7F8FA] text-[#99A1AF] cursor-not-allowed'
                : 'bg-[#111828] text-white hover:bg-[#111828]/90 active:scale-[0.98]',
            )}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Télécharger Excel (.csv)
          </button>
          <button onClick={exportPDF} disabled={loading || filteredRows.length === 0}
            className={cn(
              'px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2',
              filteredRows.length === 0
                ? 'bg-[#F7F8FA] text-[#99A1AF] cursor-not-allowed'
                : 'bg-[#C84B31] text-white hover:bg-[#C84B31]/90 active:scale-[0.98] shadow-lg shadow-[#C84B31]/20',
            )}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Télécharger PDF
          </button>
        </div>
      </div>

      {/* Table détail */}
      <div className="bg-white rounded-2xl border border-[#F7F8FA] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F7F8FA]">
          <p className="text-sm font-bold text-[#111828]">Détail des commandes</p>
          <p className="text-xs text-[#99A1AF] mt-0.5">
            {filteredRows.length} commande{filteredRows.length > 1 ? 's' : ''} · TVA 10% pré-calculée
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center">
            <div className="inline-block h-8 w-8 border-2 border-[#C84B31] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-[#99A1AF] text-sm">Aucune commande sur cette période.</p>
            <p className="text-xs text-[#99A1AF]/60 mt-1">Ajuste la période ou le filtre.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F7F8FA]">
                <tr className="text-[#99A1AF] text-[11px] font-bold uppercase tracking-wider">
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-5 py-3 text-left">Heure</th>
                  <th className="px-5 py-3 text-left">Table</th>
                  <th className="px-5 py-3 text-left">Client</th>
                  <th className="px-5 py-3 text-left">Plats</th>
                  <th className="px-5 py-3 text-right">HT</th>
                  <th className="px-5 py-3 text-right">TVA</th>
                  <th className="px-5 py-3 text-right">TTC</th>
                  <th className="px-5 py-3 text-right">Pourboire</th>
                  <th className="px-5 py-3 text-center">Paiement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F7F8FA]">
                {filteredRows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F7F8FA]/40 transition-colors">
                    <td className="px-5 py-3 text-[#111828]">{r.date}</td>
                    <td className="px-5 py-3 text-[#99A1AF]">{r.heure}</td>
                    <td className="px-5 py-3 text-[#111828] font-medium">{r.table}</td>
                    <td className="px-5 py-3 text-[#111828]">{r.client}</td>
                    <td className="px-5 py-3 text-[#99A1AF] max-w-xs truncate" title={r.plats}>{r.plats}</td>
                    <td className="px-5 py-3 text-[#99A1AF] text-right">{r.total_ht.toFixed(2)}</td>
                    <td className="px-5 py-3 text-[#99A1AF] text-right">{r.tva.toFixed(2)}</td>
                    <td className="px-5 py-3 text-[#111828] font-bold text-right">{r.total_ttc.toFixed(2)}</td>
                    <td className="px-5 py-3 text-[#99A1AF] text-right">{r.pourboire > 0 ? r.pourboire.toFixed(2) : '—'}</td>
                    <td className="px-5 py-3 text-center">
                      <MethodBadge method={r.mode_paiement} />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#F7F8FA]/70 font-bold">
                <tr>
                  <td colSpan={5} className="px-5 py-3 text-[#111828]">TOTAL</td>
                  <td className="px-5 py-3 text-right text-[#111828]">{totals.ca_ht.toFixed(2)}</td>
                  <td className="px-5 py-3 text-right text-[#111828]">{totals.tva.toFixed(2)}</td>
                  <td className="px-5 py-3 text-right text-[#111828]">{totals.ca_ttc.toFixed(2)}</td>
                  <td className="px-5 py-3 text-right text-[#111828]">{totals.pourboires_carte.toFixed(2)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// Composants partagés
// ════════════════════════════════════════════════════════════════════════════

function ClosureStatusCard({
  closureToday, autoRefreshAt, loading,
}: { closureToday: DailyClosure | null; autoRefreshAt: Date; loading: boolean }) {
  if (closureToday) {
    return (
      <div className={cn(
        'rounded-2xl p-5 border-2 flex items-start gap-4',
        closureToday.is_balanced
          ? 'bg-green-50 border-green-200'
          : 'bg-amber-50 border-amber-200',
      )}>
        <div className={cn(
          'w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0',
          closureToday.is_balanced ? 'bg-green-500/15' : 'bg-amber-500/15',
        )}>
          <span className="text-2xl">{closureToday.is_balanced ? '✅' : '⚠️'}</span>
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-[#111828]">
            Service clôturé · {closureToday.is_balanced ? 'Caisse OK' : 'Écart détecté'}
          </p>
          <p className="text-xs text-[#99A1AF] mt-1 leading-relaxed">
            Clôturé le {new Date(closureToday.closed_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}.
            Total encaissé <strong className="text-[#111828]">{formatPrice(closureToday.total_collected)}</strong> sur{' '}
            <strong className="text-[#111828]">{formatPrice(closureToday.expected_revenue)}</strong> attendus.
            {!closureToday.is_balanced && (
              <> · Écart : <strong className="text-amber-700">{formatPrice(closureToday.discrepancy)}</strong></>
            )}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl p-5 border-2 border-[#F0F1F3] bg-white flex items-start gap-4">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 bg-[#C84B31]/10">
        <span className="text-2xl">🕐</span>
      </div>
      <div className="flex-1">
        <p className="text-sm font-bold text-[#111828]">Service en cours</p>
        <p className="text-xs text-[#99A1AF] mt-1 leading-relaxed">
          {loading
            ? 'Chargement des données du jour…'
            : <>Les chiffres se mettent à jour automatiquement. Tu peux clôturer dès que le service est fini.
                Dernière mise à jour : {autoRefreshAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.</>
          }
        </p>
      </div>
    </div>
  )
}

function ClosureDetailModal({
  closure, restaurantName, onClose,
}: { closure: DailyClosure; restaurantName: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-lg font-black text-[#111828]">Clôture du {formatDateLong(closure.business_date)}</p>
            <p className="text-xs text-[#99A1AF] mt-0.5">Clôturée le {new Date(closure.closed_at).toLocaleString('fr-FR')}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-[#F7F8FA] flex items-center justify-center text-[#99A1AF]">✕</button>
        </div>

        {/* Statut */}
        <div className={cn('rounded-xl px-4 py-3 mb-5 flex items-center gap-2', closure.is_balanced ? 'bg-green-50' : 'bg-amber-50')}>
          <span className="text-xl">{closure.is_balanced ? '✅' : '⚠️'}</span>
          <p className={cn('text-sm font-bold', closure.is_balanced ? 'text-green-800' : 'text-amber-800')}>
            {closure.is_balanced ? 'Caisse équilibrée' : `Écart : ${formatPrice(closure.discrepancy)}`}
          </p>
        </div>

        {/* Résumé */}
        <div className="space-y-2 text-sm">
          <DetailRow label="Commandes payées"  value={`${closure.orders_count} (${closure.covers_count} couverts)`} />
          <DetailRow label="Encaissé carte"    value={formatPrice(closure.card_collected)} />
          <DetailRow label="Encaissé cash"     value={formatPrice(closure.cash_collected)} />
          <DetailRow label="TOTAL encaissé"    value={formatPrice(closure.total_collected)} bold />
          <hr className="border-[#F7F8FA] my-2" />
          <DetailRow label="Pourboires (serveurs)" value={formatPrice(closure.tips_total)} hint="À reverser" />
          <DetailRow label="CA attendu"        value={formatPrice(closure.expected_revenue)} />
          <DetailRow label="Pertes"            value={formatPrice(closure.write_off_amount)} hint={closure.write_off_amount > 0 ? 'tables libérées' : undefined} />
          <DetailRow label="Écart caisse"      value={formatPrice(closure.discrepancy)} bold />
        </div>

        {closure.manager_notes && (
          <div className="mt-5 bg-[#F7F8FA] rounded-xl p-3">
            <p className="text-[11px] font-bold text-[#99A1AF] uppercase tracking-wider mb-1">Notes manager</p>
            <p className="text-sm text-[#111828]">{closure.manager_notes}</p>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex gap-2">
          <button
            onClick={() => generateClosurePDF({ restaurantName, closure })}
            className="flex-1 py-3 rounded-xl bg-[#C84B31] text-white text-sm font-bold hover:bg-[#C84B31]/90"
          >
            📄 Télécharger le PDF
          </button>
          <button
            onClick={onClose}
            className="px-4 py-3 rounded-xl border border-[#F0F1F3] text-sm font-semibold text-[#99A1AF] hover:bg-[#F7F8FA]"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  )
}

function DetailRow({ label, value, bold, hint }: { label: string; value: string; bold?: boolean; hint?: string }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className={cn('text-sm', bold ? 'font-bold text-[#111828]' : 'text-[#99A1AF]')}>{label}</p>
        {hint && <p className="text-[10px] text-[#99A1AF]">{hint}</p>}
      </div>
      <p className={cn('text-sm', bold ? 'font-black text-[#111828]' : 'font-semibold text-[#111828]')}>{value}</p>
    </div>
  )
}

function KpiCard({ label, value, sub, emoji, loading }: { label: string; value: string; sub: string; emoji: string; loading: boolean }) {
  return (
    <div className="bg-white rounded-2xl px-4 py-4 border border-[#F7F8FA]">
      <div className="flex items-start justify-between mb-1.5">
        <p className="text-xs text-[#99A1AF] font-medium">{label}</p>
        <span className="text-base">{emoji}</span>
      </div>
      {loading
        ? <div className="h-7 w-20 bg-[#F7F8FA] rounded animate-pulse" />
        : <p className="text-lg font-black text-[#111828]">{value}</p>}
      <p className="text-[11px] mt-1 text-[#99A1AF]">{sub}</p>
    </div>
  )
}

function Tooltip({ text }: { text: string }) {
  return (
    <span className="relative inline-flex group">
      <span className="w-4 h-4 rounded-full bg-[#F0F1F3] text-[#99A1AF] text-[10px] font-bold flex items-center justify-center cursor-help">?</span>
      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-0 top-full mt-1.5 bg-[#111828] text-white text-[11px] leading-relaxed rounded-lg p-3 w-64 z-40 shadow-xl">
        {text}
      </span>
    </span>
  )
}

function MethodBadge({ method }: { method: ComptaOrderRow['mode_paiement'] }) {
  const conf = method === 'Carte'
    ? { bg: 'bg-[#C84B31]/10', text: 'text-[#C84B31]', emoji: '💳' }
    : method === 'Cash'
    ? { bg: 'bg-green-500/10', text: 'text-green-700', emoji: '💵' }
    : { bg: 'bg-red-500/10', text: 'text-red-600', emoji: '💸' }
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold', conf.bg, conf.text)}>
      <span>{conf.emoji}</span>
      {method}
    </span>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// Helpers
// ════════════════════════════════════════════════════════════════════════════

function toInputDate(d: Date) { return d.toISOString().split('T')[0] }
function fromInputDate(s: string) { return new Date(s + 'T00:00:00') }
function formatDateLong(s: string) {
  return new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}
function pct(n: number, total: number): string {
  if (total === 0) return '0'
  return ((n / total) * 100).toFixed(0)
}
function emptyTotals() {
  return {
    nb_commandes: 0, ca_ttc: 0, ca_ht: 0, tva: 0,
    pourboires: 0, pourboires_carte: 0, pourboires_cash: 0,
    carte: 0, cash: 0, perte: 0, couverts: 0,
  }
}

// PDF "Rapport de clôture" — compact, imprimable A4 portrait
async function generateClosurePDF(params: { restaurantName: string; closure: DailyClosure }) {
  const jspdfModule = await import('jspdf')
  const jsPDF       = jspdfModule.default
  const { closure: t, restaurantName } = params

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  // Header
  doc.setFontSize(18); doc.setFont('helvetica', 'bold')
  doc.text('Rapport de cloture', 14, 20)
  doc.setFontSize(11); doc.setFont('helvetica', 'normal'); doc.setTextColor(120)
  doc.text(restaurantName, 14, 27)
  doc.text(new Date(t.business_date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 14, 33)

  doc.setTextColor(0)

  // Statut
  const statusY = 45
  doc.setFillColor(t.is_balanced ? 220 : 254, t.is_balanced ? 240 : 243, t.is_balanced ? 220 : 199)
  doc.roundedRect(14, statusY, 182, 14, 2, 2, 'F')
  doc.setFontSize(11); doc.setFont('helvetica', 'bold')
  doc.setTextColor(t.is_balanced ? 40 : 120, t.is_balanced ? 120 : 80, 40)
  doc.text(t.is_balanced ? 'Caisse equilibree' : 'Ecart detecte dans la caisse', 20, statusY + 9)

  doc.setTextColor(0); doc.setFontSize(11); doc.setFont('helvetica', 'bold')
  doc.text('Encaissements', 14, 72)

  doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
  const lines = [
    ['Commandes payees',       `${t.orders_count}`],
    ['Couverts',               `${t.covers_count}`],
    ['',                       ''],
    ['Encaisse par carte',     `${t.card_collected.toFixed(2)} MAD`],
    ['Encaisse en cash',       `${t.cash_collected.toFixed(2)} MAD`],
    ['TOTAL encaisse',         `${t.total_collected.toFixed(2)} MAD`],
    ['',                       ''],
    ['Pourboires (serveurs)',  `${t.tips_total.toFixed(2)} MAD`],
    ['',                       ''],
    ['CA attendu (commandes)', `${t.expected_revenue.toFixed(2)} MAD`],
    ['Pertes (write-off)',     `${t.write_off_amount.toFixed(2)} MAD`],
    ['ECART',                  `${t.discrepancy.toFixed(2)} MAD`],
  ]

  let y = 80
  for (const [label, val] of lines) {
    if (!label && !val) { y += 3; continue }
    const isTotal = label === 'TOTAL encaisse' || label === 'ECART'
    if (isTotal) { doc.setFont('helvetica', 'bold') } else { doc.setFont('helvetica', 'normal') }
    doc.text(label, 18, y)
    doc.text(val, 196, y, { align: 'right' })
    y += 6
  }

  if (t.manager_notes) {
    y += 4
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11)
    doc.text('Notes du manager', 14, y); y += 6
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
    const split = doc.splitTextToSize(t.manager_notes, 180)
    doc.text(split, 18, y)
  }

  doc.setFontSize(8); doc.setTextColor(150)
  doc.text(
    `Genere par Tableat le ${new Date().toLocaleDateString('fr-FR')} a ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
    14, 285,
  )

  doc.save(`cloture_${t.business_date}.pdf`)
}
