'use client'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'
import { useRestaurant } from '@/hooks/useRestaurant'
import {
  getComptabiliteDataAction,
  getClosureForDateAction,
  getAllClosuresAction,
  getRestaurantHoursAction,
  type ComptaData,
  type ComptaOrderRow,
  type DailyClosure,
  type RestaurantHours,
} from './actions'

// ────────────────────────────────────────────────────────────────────────────
// Page Comptabilité & Caisse
//
// 2 onglets clairs :
//
//   • "Comptabilité" : vue par PÉRIODE (du → au) pour la fiscalité et
//     l'expert-comptable. CA encaissé, ventilation carte/cash, pourboires à
//     reverser, pertes, export CSV/PDF. Pas de TVA calculée (hors-scope V1).
//
//   • "Caisse"       : vue par JOUR PRÉCIS. Le manager choisit une date →
//     on affiche la clôture de ce jour (encaissements, écart, pourboires,
//     pertes) + PDF téléchargeable. La clôture se déclenche automatiquement
//     chaque nuit à la fermeture du restaurant (pas de bouton manuel V1).
// ────────────────────────────────────────────────────────────────────────────

type Tab = 'compta' | 'caisse'

export default function ComptabilitePage() {
  const { restaurant } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''
  const [tab, setTab] = useState<Tab>('compta')

  const TABS: { key: Tab; label: string; sub: string }[] = [
    { key: 'compta', label: 'Comptabilité', sub: 'revenus sur une période' },
    { key: 'caisse', label: 'Caisse',       sub: 'clôture d’un jour précis' },
  ]

  return (
    <div className="flex flex-col min-h-full">
      <Header title="Comptabilité" subtitle="Revenus encaissés et clôtures de caisse" />

      <div className="px-4 md:px-8 pt-6">
        {/* Tabs */}
        <div className="inline-flex gap-1 bg-white rounded-2xl p-1 border border-[#F0F1F3] w-full max-w-xl">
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

      {tab === 'compta' && <ComptaView restaurantId={restaurantId} restaurantName={restaurant?.name} />}
      {tab === 'caisse' && <CaisseView restaurantId={restaurantId} restaurantName={restaurant?.name} />}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// ONGLET 1 — "COMPTABILITÉ" : vue par période + exports
// ════════════════════════════════════════════════════════════════════════════

type Shortcut = { label: string; days: number }
const SHORTCUTS: Shortcut[] = [
  { label: "Aujourd'hui", days: 0 },
  { label: 'Hier', days: 1 },
  { label: '7 jours', days: 7 },
  { label: '30 jours', days: 30 },
  { label: 'Ce mois', days: -1 },
]

function ComptaView({ restaurantId, restaurantName }: { restaurantId: string; restaurantName?: string }) {
  const today = useMemo(() => new Date(), [])
  const defaultFrom = useMemo(() => {
    const d = new Date()
    d.setDate(today.getDate() - 6)
    return d
  }, [today])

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
    const headers = ['Date', 'Heure', 'Table', 'Client', 'Plats', 'Total (MAD)', 'Pourboire carte (MAD)', 'Paiement']
    const csvRows = [
      headers.join(';'),
      ...filteredRows.map((r) => [
        r.date, r.heure, r.table, r.client,
        `"${r.plats.replace(/"/g, '""')}"`,
        r.total.toFixed(2),
        r.pourboire.toFixed(2),
        r.mode_paiement,
      ].join(';')),
      '',
      `TOTAL;;;;;${totals.ca.toFixed(2)};${totals.pourboires_carte.toFixed(2)};`,
      '',
      `Pourboires carte a reverser aux serveurs;;;;;;${totals.pourboires_carte.toFixed(2)};`,
      `Pertes (tables liberees sans paiement);;;;;${totals.perte.toFixed(2)};;`,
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
      `Chiffre d'affaires encaisse : ${totals.ca.toFixed(2)} MAD`,
      `  - dont carte : ${totals.carte.toFixed(2)} MAD`,
      `  - dont cash  : ${totals.cash.toFixed(2)} MAD`,
      `Pourboires carte (a reverser aux serveurs) : ${totals.pourboires_carte.toFixed(2)} MAD`,
      `Pertes (tables liberees sans paiement) : ${totals.perte.toFixed(2)} MAD`,
    ]
    resumeLines.forEach((line, i) => doc.text(line, 14, 38 + i * 5))

    autoTable(doc, {
      startY: 78,
      head: [['Date', 'Heure', 'Table', 'Client', 'Plats', 'Total', 'Pourboire', 'Paiement']],
      body: filteredRows.map((r) => [
        r.date, r.heure, r.table, r.client,
        r.plats.length > 40 ? r.plats.slice(0, 37) + '...' : r.plats,
        r.total.toFixed(2),
        r.pourboire.toFixed(2),
        r.mode_paiement,
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [200, 75, 49], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [247, 248, 250] },
    })

    const finalY = (doc as any).lastAutoTable?.finalY ?? 78
    doc.setFontSize(8); doc.setTextColor(150)
    doc.text(
      `Genere par Tableat le ${new Date().toLocaleDateString('fr-FR')} a ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
      14, finalY + 10,
    )

    doc.save(`comptabilite_${toInputDate(from)}_au_${toInputDate(to)}.pdf`)
  }

  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-6">
      {/* Sélecteur période */}
      <div className="bg-white rounded-2xl border border-[#F0F1F3] p-5">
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
              className="px-3 py-2 text-sm text-[#111828] border border-[#F0F1F3] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-[#F7F8FA]" />
          </div>
          <span className="text-[#99A1AF] text-sm">→</span>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#99A1AF] whitespace-nowrap">Au</label>
            <input type="date" value={toInputDate(to)} min={toInputDate(from)} max={toInputDate(today)}
              onChange={(e) => { setTo(fromInputDate(e.target.value)); setActiveShortcut('') }}
              className="px-3 py-2 text-sm text-[#111828] border border-[#F0F1F3] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-[#F7F8FA]" />
          </div>
        </div>
      </div>

      {/* KPIs revenus encaissés */}
      <div>
        <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-3">Revenus du restaurant</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="CA encaissé" value={formatPrice(totals.ca)} sub={`${totals.nb_commandes} cmd · ${totals.couverts} couv.`} emoji="💰" loading={loading} />
          <KpiCard label="Encaissé carte" value={formatPrice(totals.carte)} sub={pct(totals.carte, totals.ca) + '% du CA'} emoji="💳" loading={loading} />
          <KpiCard label="Encaissé cash"  value={formatPrice(totals.cash)}  sub={pct(totals.cash, totals.ca) + '% du CA'} emoji="💵" loading={loading} />
          <KpiCard label="Pertes"         value={formatPrice(totals.perte)} sub={totals.perte > 0 ? 'tables libérées' : 'aucune'} emoji="💸" loading={loading} variant={totals.perte > 0 ? 'warn' : 'default'} />
        </div>
      </div>

      {/* Pourboires — bloc séparé car n'appartient pas au restaurant */}
      <div className="bg-white rounded-2xl px-5 py-4 border border-[#F0F1F3] flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[#C84B31]/10 flex items-center justify-center flex-shrink-0">
          <span className="text-2xl">🤝</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-3 flex-wrap">
            <p className="text-xs text-[#99A1AF] font-semibold uppercase tracking-wider">Pourboires par carte</p>
            {loading
              ? <div className="h-6 w-24 bg-[#F7F8FA] rounded animate-pulse" />
              : <p className="text-xl font-black text-[#C84B31]">{formatPrice(totals.pourboires_carte)}</p>}
          </div>
          <p className="text-[11px] mt-1 text-[#99A1AF] leading-relaxed">
            Les pourboires laissés par carte <strong className="text-[#111828]">n’appartiennent pas au restaurant</strong>. À reverser aux serveurs. Les pourboires en cash sont donnés directement au serveur — ils ne passent pas par l’app.
          </p>
        </div>
      </div>

      {/* Export + filtre */}
      <div className="bg-white rounded-2xl border border-[#F0F1F3] p-5 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-xs font-semibold text-[#99A1AF] whitespace-nowrap">Filtrer par paiement</label>
          <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value as any)}
            className="px-3 py-2 text-sm text-[#111828] border border-[#F0F1F3] rounded-xl bg-[#F7F8FA] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30">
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

      {/* Tableau détail */}
      <div className="bg-white rounded-2xl border border-[#F0F1F3] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F0F1F3]">
          <p className="text-sm font-bold text-[#111828]">Détail des commandes</p>
          <p className="text-xs text-[#99A1AF] mt-0.5">
            {filteredRows.length} commande{filteredRows.length > 1 ? 's' : ''} sur la période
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
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-right">Pourboire</th>
                  <th className="px-5 py-3 text-center">Paiement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F1F3]">
                {filteredRows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F7F8FA]/60 transition-colors">
                    <td className="px-5 py-3 text-[#111828]">{r.date}</td>
                    <td className="px-5 py-3 text-[#99A1AF]">{r.heure}</td>
                    <td className="px-5 py-3 text-[#111828] font-medium">{r.table}</td>
                    <td className="px-5 py-3 text-[#111828]">{r.client}</td>
                    <td className="px-5 py-3 text-[#99A1AF] max-w-xs truncate" title={r.plats}>{r.plats}</td>
                    <td className="px-5 py-3 text-[#111828] font-bold text-right">{r.total.toFixed(2)}</td>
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
                  <td className="px-5 py-3 text-right text-[#111828]">{totals.ca.toFixed(2)}</td>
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
// ONGLET 2 — "CAISSE" : clôture d'un jour précis
// ════════════════════════════════════════════════════════════════════════════

function CaisseView({ restaurantId, restaurantName }: { restaurantId: string; restaurantName?: string }) {
  const [hours, setHours]     = useState<RestaurantHours | null>(null)
  const [closures, setClosures] = useState<DailyClosure[]>([])
  // Par défaut : aujourd'hui (feedback Yassir — il peut vouloir checker
  // la caisse 10 min après la fermeture, avant même que la clôture automatique
  // ait tourné). Le fallback sur "hier" ou "dernière clôture" créait de la
  // confusion.
  const [selectedDate, setSelectedDate] = useState<string>(toInputDate(new Date()))
  const [closureForDate, setClosureForDate] = useState<DailyClosure | null>(null)
  // Totaux en direct pour la journée en cours (récupérés depuis les commandes
  // si aucune clôture n'existe encore) — permet de voir le CA live avant la
  // clôture automatique de 23h59.
  const [liveToday, setLiveToday] = useState<ComptaData | null>(null)
  const [loading, setLoading] = useState(true)

  // 1er fetch : horaires + dernières clôtures
  useEffect(() => {
    if (!restaurantId) return
    setLoading(true)
    Promise.all([
      getRestaurantHoursAction(restaurantId),
      getAllClosuresAction(restaurantId, 0, 90),
    ]).then(([h, cls]) => {
      setHours(h)
      setClosures(cls)
      setLoading(false)
    })
  }, [restaurantId])

  // À chaque changement de date : charger la clôture correspondante.
  // Si la date = aujourd'hui et qu'aucune clôture n'existe, on charge les
  // totaux live pour afficher un aperçu temps réel.
  const todayStr = toInputDate(new Date())
  const isToday = selectedDate === todayStr

  useEffect(() => {
    if (!restaurantId || !selectedDate) return
    let cancelled = false
    ;(async () => {
      const c = await getClosureForDateAction(restaurantId, selectedDate)
      if (cancelled) return
      setClosureForDate(c)
      // Live totals seulement pour aujourd'hui et si pas de clôture encore.
      if (!c && selectedDate === todayStr) {
        const live = await getComptabiliteDataAction(restaurantId, selectedDate, selectedDate)
        if (!cancelled) setLiveToday(live)
      } else {
        setLiveToday(null)
      }
    })()
    return () => { cancelled = true }
  }, [restaurantId, selectedDate, todayStr])

  const recentClosures = closures.slice(0, 7) // 7 derniers jours en quick-pick

  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-6">
      {/* Bannière info — horaires de clôture */}
      {hours && <ClosureInfoBanner hours={hours} />}

      {/* Sélecteur de jour */}
      <div className="bg-white rounded-2xl border border-[#F0F1F3] p-5">
        <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-3">Choisir un jour</p>
        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="date"
            value={selectedDate}
            max={toInputDate(new Date())}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-3 text-sm font-semibold text-[#111828] border border-[#F0F1F3] rounded-xl bg-[#F7F8FA] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
          />
          {/* Raccourci "Aujourd'hui" — toujours dispo, en premier */}
          <button
            onClick={() => setSelectedDate(todayStr)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
              selectedDate === todayStr
                ? 'bg-[#111828] text-white'
                : 'bg-[#F7F8FA] text-[#99A1AF] hover:text-[#111828]',
            )}
          >
            Aujourd&apos;hui
          </button>
          {recentClosures.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-[#99A1AF] uppercase tracking-wider">Derniers clôturés :</span>
              {recentClosures.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedDate(c.business_date)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                    selectedDate === c.business_date
                      ? 'bg-[#111828] text-white'
                      : 'bg-[#F7F8FA] text-[#99A1AF] hover:text-[#111828]',
                  )}
                >
                  {formatShortDate(c.business_date)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Contenu : clôture officielle, live du jour, ou placeholder */}
      {loading ? (
        <div className="p-10 text-center">
          <div className="inline-block h-8 w-8 border-2 border-[#C84B31] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : closureForDate ? (
        <ClosureFull
          closure={closureForDate}
          restaurantName={restaurantName ?? 'Restaurant'}
        />
      ) : isToday ? (
        <LiveTodayView data={liveToday} hours={hours} />
      ) : (
        <NoClosureYet
          date={selectedDate}
          hours={hours}
        />
      )}
    </div>
  )
}

function ClosureInfoBanner({ hours }: { hours: RestaurantHours }) {
  const afterMidnight = (() => {
    const [oh, om] = hours.opening_time.split(':').map(Number)
    const [ch, cm] = hours.closing_time.split(':').map(Number)
    return (ch * 60 + cm) <= (oh * 60 + om)
  })()

  return (
    <div className="bg-white rounded-2xl border border-[#F0F1F3] p-5 flex items-start gap-4">
      <div className="w-12 h-12 rounded-2xl bg-[#C84B31]/10 flex items-center justify-center flex-shrink-0">
        <span className="text-2xl">🕐</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-[#111828]">Clôture automatique de caisse</p>
        <p className="text-xs text-[#99A1AF] mt-1 leading-relaxed">
          Ton service ouvre à <strong className="text-[#111828]">{hours.opening_time}</strong> et ferme à{' '}
          <strong className="text-[#111828]">{hours.closing_time}</strong>
          {afterMidnight && <span className="text-[#99A1AF]"> (après minuit)</span>}.
          La caisse se clôture <strong className="text-[#111828]">automatiquement</strong> peu après la fermeture —
          le rapport officiel apparaît ici dès qu&apos;elle a tourné. Avant ça, tu peux suivre les totaux du jour en direct ci-dessous.
        </p>
        {hours.last_auto_closure_at && (
          <p className="text-[11px] text-[#99A1AF]/80 mt-1.5">
            Dernière clôture automatique : {new Date(hours.last_auto_closure_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}
          </p>
        )}
      </div>
    </div>
  )
}

function NoClosureYet({ date, hours }: { date: string; hours: RestaurantHours | null }) {
  const todayStr = toInputDate(new Date())
  const isFuture = date > todayStr

  if (isFuture) {
    return (
      <div className="bg-white rounded-2xl border border-[#F0F1F3] p-8 text-center">
        <p className="text-3xl mb-2">📅</p>
        <p className="text-sm font-bold text-[#111828]">Jour à venir</p>
        <p className="text-xs text-[#99A1AF] mt-2 max-w-md mx-auto leading-relaxed">
          Tu ne peux pas consulter la caisse d&apos;un jour qui n&apos;est pas encore arrivé.
        </p>
      </div>
    )
  }

  // Jour passé sans clôture — anomalie (aujourd'hui est géré par LiveTodayView
  // côté CaisseView, pas ici).
  // hours peut servir plus tard pour afficher un hint — on le garde en prop.
  void hours
  return (
    <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-8 text-center">
      <p className="text-3xl mb-2">⚠️</p>
      <p className="text-sm font-bold text-amber-900">Aucune clôture enregistrée pour ce jour</p>
      <p className="text-xs text-amber-700 mt-2 max-w-md mx-auto leading-relaxed">
        Le {formatDateLong(date)} n&apos;a pas de clôture automatique archivée. C&apos;est anormal —
        il se peut que la clôture automatique n&apos;ait pas tourné (restaurant fermé ce jour, ou
        problème technique). Contacte le support Tableat si besoin.
      </p>
    </div>
  )
}

// Vue "en direct" pour la journée en cours, avant que la clôture automatique
// n'ait tourné. Montre les totaux calculés depuis les commandes déjà payées.
// Couvre le cas "je regarde ma caisse 10 min après la fermeture" (feedback Yassir).
function LiveTodayView({ data, hours }: { data: ComptaData | null; hours: RestaurantHours | null }) {
  if (!data) {
    return (
      <div className="p-10 text-center">
        <div className="inline-block h-8 w-8 border-2 border-[#C84B31] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const t = data.totaux
  const aucuneCommande = t.nb_commandes === 0

  return (
    <div className="flex flex-col gap-4">
      {/* Bandeau live */}
      <div className="rounded-2xl p-5 border-2 bg-blue-50 border-blue-200 flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-500/15 flex items-center justify-center flex-shrink-0">
          <span className="text-2xl">🟢</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-[#111828]">
            En direct · journée en cours
          </p>
          <p className="text-xs text-[#99A1AF] mt-1 leading-relaxed">
            Totaux calculés à partir des commandes déjà payées aujourd&apos;hui.
            Le rapport officiel apparaîtra dès que la clôture automatique aura tourné
            {hours?.closing_time && <> (peu après <strong className="text-[#111828]">{hours.closing_time}</strong>)</>}.
          </p>
        </div>
      </div>

      {aucuneCommande ? (
        <div className="bg-white rounded-2xl border border-[#F0F1F3] p-8 text-center">
          <p className="text-3xl mb-2">☕</p>
          <p className="text-sm font-bold text-[#111828]">Aucune commande payée pour l&apos;instant</p>
          <p className="text-xs text-[#99A1AF] mt-2 max-w-md mx-auto leading-relaxed">
            Dès qu&apos;un client règle sa table, les totaux apparaissent ici en direct.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#F0F1F3] p-5">
          <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-4">Détail en direct</p>
          <div className="space-y-2.5">
            <DetailRow label="Commandes payées"  value={`${t.nb_commandes} (${t.couverts} couverts)`} />
            <DetailRow label="Encaissé carte"    value={formatPrice(t.carte)} />
            <DetailRow label="Encaissé cash"     value={formatPrice(t.cash)} />
            <DetailRow label="TOTAL encaissé"    value={formatPrice(t.ca)} bold />
            <hr className="border-[#F0F1F3] my-3" />
            <DetailRow label="Pourboires carte (à reverser aux serveurs)" value={formatPrice(t.pourboires_carte)} highlight />
            <DetailRow label="Pertes (tables libérées sans paiement)"    value={formatPrice(t.perte)} muted={t.perte === 0} warn={t.perte > 0} />
          </div>
        </div>
      )}
    </div>
  )
}

function ClosureFull({ closure, restaurantName }: { closure: DailyClosure; restaurantName: string }) {
  const attendu = closure.expected_revenue || (closure.total_collected + closure.write_off_amount)
  return (
    <div className="flex flex-col gap-4">
      {/* Statut */}
      <div className={cn(
        'rounded-2xl p-5 border-2 flex items-start gap-4',
        closure.is_balanced ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200',
      )}>
        <div className={cn(
          'w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0',
          closure.is_balanced ? 'bg-green-500/15' : 'bg-amber-500/15',
        )}>
          <span className="text-2xl">{closure.is_balanced ? '✅' : '⚠️'}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-[#111828]">
            Caisse du {formatDateLong(closure.business_date)} — {closure.is_balanced ? 'équilibrée' : `écart : ${formatPrice(closure.discrepancy)}`}
          </p>
          <p className="text-xs text-[#99A1AF] mt-1 leading-relaxed">
            Clôturée le {new Date(closure.closed_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}.
            Total encaissé <strong className="text-[#111828]">{formatPrice(closure.total_collected)}</strong> sur{' '}
            <strong className="text-[#111828]">{formatPrice(attendu)}</strong> attendus.
          </p>
        </div>
      </div>

      {/* Détail */}
      <div className="bg-white rounded-2xl border border-[#F0F1F3] p-5">
        <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-4">Détail de la caisse</p>
        <div className="space-y-2.5">
          <DetailRow label="Commandes payées"  value={`${closure.orders_count} (${closure.covers_count} couverts)`} />
          <DetailRow label="Encaissé carte"    value={formatPrice(closure.card_collected)} />
          <DetailRow label="Encaissé cash"     value={formatPrice(closure.cash_collected)} />
          <DetailRow label="TOTAL encaissé"    value={formatPrice(closure.total_collected)} bold />
          <hr className="border-[#F0F1F3] my-3" />
          <DetailRow label="Pourboires carte (à reverser aux serveurs)" value={formatPrice(closure.tips_total)} highlight />
          <DetailRow label="Pertes (tables libérées sans paiement)"    value={formatPrice(closure.write_off_amount)} muted={closure.write_off_amount === 0} warn={closure.write_off_amount > 0} />
          {Math.abs(closure.discrepancy) > 0 && (
            <DetailRow label="Écart de caisse" value={formatPrice(closure.discrepancy)} warn />
          )}
        </div>
      </div>

      {closure.manager_notes && (
        <div className="bg-[#F7F8FA] rounded-2xl p-4">
          <p className="text-[11px] font-bold text-[#99A1AF] uppercase tracking-wider mb-1.5">Notes du manager</p>
          <p className="text-sm text-[#111828] leading-relaxed">{closure.manager_notes}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => generateClosurePDF({ restaurantName, closure })}
          className="px-4 py-2.5 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#C84B31]/90 active:scale-[0.98] transition-all flex items-center gap-2 shadow-lg shadow-[#C84B31]/20"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Télécharger le rapport PDF
        </button>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// Composants partagés
// ════════════════════════════════════════════════════════════════════════════

function DetailRow({
  label, value, bold, highlight, warn, muted,
}: {
  label: string
  value: string
  bold?: boolean
  highlight?: boolean
  warn?: boolean
  muted?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <p className={cn(
        'text-sm',
        bold ? 'font-bold text-[#111828]' : muted ? 'text-[#99A1AF]' : 'text-[#99A1AF]',
      )}>{label}</p>
      <p className={cn(
        'text-sm whitespace-nowrap',
        bold     ? 'font-black text-[#111828]' :
        highlight ? 'font-bold text-[#C84B31]' :
        warn      ? 'font-bold text-amber-700' :
        muted     ? 'text-[#99A1AF]' :
                    'font-semibold text-[#111828]',
      )}>{value}</p>
    </div>
  )
}

function KpiCard({
  label, value, sub, emoji, loading, variant,
}: {
  label: string
  value: string
  sub: string
  emoji: string
  loading: boolean
  variant?: 'default' | 'warn'
}) {
  return (
    <div className={cn(
      'rounded-2xl px-4 py-4 border',
      variant === 'warn' ? 'bg-red-50/40 border-red-100' : 'bg-white border-[#F0F1F3]',
    )}>
      <div className="flex items-start justify-between mb-1.5">
        <p className="text-xs text-[#99A1AF] font-medium">{label}</p>
        <span className="text-base">{emoji}</span>
      </div>
      {loading
        ? <div className="h-7 w-20 bg-[#F7F8FA] rounded animate-pulse" />
        : <p className={cn('text-lg font-black', variant === 'warn' && value !== '0 MAD' ? 'text-red-600' : 'text-[#111828]')}>{value}</p>}
      <p className="text-[11px] mt-1 text-[#99A1AF]">{sub}</p>
    </div>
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
function formatShortDate(s: string) {
  const d = new Date(s + 'T12:00:00')
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
}
function pct(n: number, total: number): string {
  if (total === 0) return '0'
  return ((n / total) * 100).toFixed(0)
}
function emptyTotals() {
  return {
    nb_commandes: 0, ca: 0, pourboires_carte: 0,
    carte: 0, cash: 0, perte: 0, couverts: 0,
  }
}

// PDF "Rapport de clôture" — compact, imprimable A4 portrait
async function generateClosurePDF(params: { restaurantName: string; closure: DailyClosure }) {
  const jspdfModule = await import('jspdf')
  const jsPDF       = jspdfModule.default
  const { closure: t, restaurantName } = params

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  doc.setFontSize(18); doc.setFont('helvetica', 'bold')
  doc.text('Rapport de caisse', 14, 20)
  doc.setFontSize(11); doc.setFont('helvetica', 'normal'); doc.setTextColor(120)
  doc.text(restaurantName, 14, 27)
  doc.text(new Date(t.business_date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 14, 33)

  doc.setTextColor(0)

  const statusY = 45
  doc.setFillColor(t.is_balanced ? 220 : 254, t.is_balanced ? 240 : 243, t.is_balanced ? 220 : 199)
  doc.roundedRect(14, statusY, 182, 14, 2, 2, 'F')
  doc.setFontSize(11); doc.setFont('helvetica', 'bold')
  doc.setTextColor(t.is_balanced ? 40 : 120, t.is_balanced ? 120 : 80, 40)
  doc.text(t.is_balanced ? 'Caisse equilibree' : 'Ecart detecte dans la caisse', 20, statusY + 9)

  doc.setTextColor(0); doc.setFontSize(11); doc.setFont('helvetica', 'bold')
  doc.text('Encaissements', 14, 72)

  doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
  const lines: [string, string][] = [
    ['Commandes payees',       `${t.orders_count}`],
    ['Couverts',               `${t.covers_count}`],
    ['',                       ''],
    ['Encaisse par carte',     `${t.card_collected.toFixed(2)} MAD`],
    ['Encaisse en cash',       `${t.cash_collected.toFixed(2)} MAD`],
    ['TOTAL encaisse',         `${t.total_collected.toFixed(2)} MAD`],
    ['',                       ''],
    ['Pourboires (a reverser aux serveurs)', `${t.tips_total.toFixed(2)} MAD`],
    ['',                       ''],
    ['CA attendu (commandes)', `${t.expected_revenue.toFixed(2)} MAD`],
    ['Pertes (tables liberees)', `${t.write_off_amount.toFixed(2)} MAD`],
    ['ECART',                  `${t.discrepancy.toFixed(2)} MAD`],
  ]

  let y = 80
  for (const [label, val] of lines) {
    if (!label && !val) { y += 3; continue }
    const isTotal = label === 'TOTAL encaisse' || label === 'ECART'
    if (isTotal) doc.setFont('helvetica', 'bold'); else doc.setFont('helvetica', 'normal')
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

  doc.save(`caisse_${t.business_date}.pdf`)
}
