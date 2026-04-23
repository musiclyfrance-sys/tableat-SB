'use client'
import { useState, useEffect, useCallback } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'
import { useRestaurant } from '@/hooks/useRestaurant'
import {
  getComptabiliteDataAction,
  getRecentClosuresAction,
  getClosureForDateAction,
  type ComptaData,
  type ComptaOrderRow,
  type DailyClosure,
} from './actions'

// ────────────────────────────────────────────────────────────────────────────
// Comptabilité : 2 onglets.
//   - "Aujourd'hui" : état temps réel de la journée en cours + clôtures récentes.
//   - "Historique"  : filtre par période + export Excel/PDF (ancienne page).
// Les 2 onglets partagent le Header, la sidebar, l'auth — tout le layout.
// ────────────────────────────────────────────────────────────────────────────

type Tab = 'today' | 'history'

type Shortcut = { label: string; days: number }
const SHORTCUTS: Shortcut[] = [
  { label: "Aujourd'hui", days: 0 },
  { label: 'Hier', days: 1 },
  { label: '7 jours', days: 7 },
  { label: '30 jours', days: 30 },
  { label: 'Ce mois', days: -1 },
]

function toInputDate(d: Date) { return d.toISOString().split('T')[0] }
function fromInputDate(s: string) { return new Date(s + 'T00:00:00') }

export default function ComptabilitePage() {
  const { restaurant } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''
  const [tab, setTab] = useState<Tab>('today')

  return (
    <div className="flex flex-col min-h-full">
      <Header title="Comptabilité" subtitle="Rapport de caisse, TVA et exports" />

      <div className="px-4 md:px-8 pt-6">
        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-2xl p-1 border border-[#F0F1F3] max-w-md">
          <button
            onClick={() => setTab('today')}
            className={cn(
              'flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all',
              tab === 'today'
                ? 'bg-[#111828] text-white shadow-sm'
                : 'text-[#99A1AF] hover:text-[#111828]',
            )}
          >
            Aujourd&apos;hui
          </button>
          <button
            onClick={() => setTab('history')}
            className={cn(
              'flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all',
              tab === 'history'
                ? 'bg-[#111828] text-white shadow-sm'
                : 'text-[#99A1AF] hover:text-[#111828]',
            )}
          >
            Historique
          </button>
        </div>
      </div>

      {tab === 'today'   && <TodayView restaurantId={restaurantId} restaurantName={restaurant?.name} />}
      {tab === 'history' && <HistoryView restaurantId={restaurantId} restaurantName={restaurant?.name} />}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// VUE "AUJOURD'HUI" — état live + clôture auto
// ════════════════════════════════════════════════════════════════════════════

function TodayView({ restaurantId, restaurantName }: { restaurantId: string; restaurantName?: string }) {
  const todayStr = toInputDate(new Date())
  const [data, setData] = useState<ComptaData | null>(null)
  const [closureToday, setClosureToday] = useState<DailyClosure | null>(null)
  const [recentClosures, setRecentClosures] = useState<DailyClosure[]>([])
  const [loading, setLoading] = useState(true)
  const [autoRefreshAt, setAutoRefreshAt] = useState<Date>(new Date())

  const fetchAll = useCallback(async () => {
    if (!restaurantId) return
    setLoading(true)
    const [compta, todayClosure, recent] = await Promise.all([
      getComptabiliteDataAction(restaurantId, todayStr, todayStr),
      getClosureForDateAction(restaurantId, todayStr),
      getRecentClosuresAction(restaurantId, 14),
    ])
    setData(compta)
    setClosureToday(todayClosure)
    setRecentClosures(recent)
    setLoading(false)
    setAutoRefreshAt(new Date())
  }, [restaurantId, todayStr])

  useEffect(() => { fetchAll() }, [fetchAll])

  // Auto-refresh toutes les 60s tant qu'on est sur cet onglet
  useEffect(() => {
    const id = setInterval(fetchAll, 60000)
    return () => clearInterval(id)
  }, [fetchAll])

  const totals = data?.totaux ?? {
    nb_commandes: 0, ca_ttc: 0, ca_ht: 0, tva: 0,
    pourboires: 0, pourboires_carte: 0, pourboires_cash: 0,
    carte: 0, cash: 0, perte: 0, couverts: 0,
  }

  const kpis = [
    { label: 'Commandes payées',    value: String(totals.nb_commandes), sub: `${totals.couverts} couverts`,     emoji: '🧾' },
    { label: 'Chiffre d\'affaires', value: formatPrice(totals.ca_ttc),  sub: `HT ${formatPrice(totals.ca_ht)}`,  emoji: '💰' },
    { label: 'Encaissé carte',      value: formatPrice(totals.carte),   sub: `${percent(totals.carte, totals.ca_ttc)}%`, emoji: '💳' },
    { label: 'Encaissé cash',       value: formatPrice(totals.cash),    sub: `${percent(totals.cash, totals.ca_ttc)}%`,  emoji: '💵' },
    { label: 'Pourboires',          value: formatPrice(totals.pourboires), sub: `carte ${formatPrice(totals.pourboires_carte)}`, emoji: '🤝' },
    { label: 'Pertes',              value: formatPrice(totals.perte),   sub: 'tables libérées impayées', emoji: '💸' },
  ]

  // Export PDF du closure d'aujourd'hui (ou de la journée en cours)
  const exportClosurePDF = async () => {
    if (!closureToday && !data) return
    await generateClosurePDF({
      restaurantName: restaurantName ?? 'Restaurant',
      businessDate:   todayStr,
      closure:        closureToday,
      liveTotals:     totals,
    })
  }

  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-6">
      {/* Bannière statut clôture */}
      <ClosureStatusCard
        closureToday={closureToday}
        autoRefreshAt={autoRefreshAt}
        loading={loading}
      />

      {/* KPIs live */}
      <div>
        <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-3">
          Journée du {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {kpis.map((k) => (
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

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={exportClosurePDF}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#C84B31]/90 active:scale-[0.98] transition-all flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Télécharger le rapport PDF
        </button>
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

      {/* Clôtures récentes */}
      <div className="bg-white rounded-2xl border border-[#F7F8FA] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F7F8FA] flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-[#111828]">Clôtures récentes</p>
            <p className="text-xs text-[#99A1AF] mt-0.5">Archivées automatiquement à l&apos;heure de fermeture</p>
          </div>
        </div>
        {recentClosures.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-[#99A1AF] text-sm">Aucune clôture enregistrée pour l&apos;instant.</p>
            <p className="text-[11px] text-[#99A1AF]/80 mt-2 max-w-md mx-auto leading-relaxed">
              La première clôture se créera automatiquement à l&apos;heure de fermeture définie dans
              <strong className="text-[#111828]"> Paramètres → Horaires</strong>.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F7F8FA]">
                <tr className="text-[#99A1AF] text-[11px] font-bold uppercase tracking-wider">
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-5 py-3 text-right">Total encaissé</th>
                  <th className="px-5 py-3 text-right">Carte</th>
                  <th className="px-5 py-3 text-right">Cash</th>
                  <th className="px-5 py-3 text-right">Attendu</th>
                  <th className="px-5 py-3 text-right">Écart</th>
                  <th className="px-5 py-3 text-center">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F7F8FA]">
                {recentClosures.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F7F8FA]/40 transition-colors">
                    <td className="px-5 py-3 text-[#111828] font-medium">
                      {new Date(c.business_date + 'T12:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                      <span className="text-[#99A1AF] text-xs ml-2">{c.orders_count} cmd · {c.covers_count} couv.</span>
                    </td>
                    <td className="px-5 py-3 text-right text-[#111828] font-bold">{formatPrice(c.total_collected)}</td>
                    <td className="px-5 py-3 text-right text-[#99A1AF]">{formatPrice(c.card_collected)}</td>
                    <td className="px-5 py-3 text-right text-[#99A1AF]">{formatPrice(c.cash_collected)}</td>
                    <td className="px-5 py-3 text-right text-[#99A1AF]">{formatPrice(c.expected_revenue)}</td>
                    <td className={cn(
                      'px-5 py-3 text-right font-medium',
                      Math.abs(c.discrepancy) < 0.01 ? 'text-[#99A1AF]' : c.discrepancy > 0 ? 'text-red-600' : 'text-green-600',
                    )}>
                      {c.discrepancy > 0 ? '+' : ''}{formatPrice(c.discrepancy)}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {c.is_balanced ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">
                          ✓ OK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                          ⚠ Anomalie
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// Carte de statut en haut de l'onglet "Aujourd'hui"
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
            Clôture du jour : {closureToday.is_balanced ? 'OK' : 'Écart détecté'}
          </p>
          <p className="text-xs text-[#99A1AF] mt-1 leading-relaxed">
            Clôturée le {new Date(closureToday.closed_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}.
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
            : <>La clôture se lancera automatiquement à l&apos;heure de fermeture définie dans{' '}
                <strong className="text-[#111828]">Paramètres → Horaires</strong>.
                Dernière mise à jour : {autoRefreshAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.</>
          }
        </p>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// VUE "HISTORIQUE" — filtre période + export (quasi identique à l'ancienne page)
// ════════════════════════════════════════════════════════════════════════════

function HistoryView({ restaurantId, restaurantName }: { restaurantId: string; restaurantName?: string }) {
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

  const totals = data?.totaux ?? {
    nb_commandes: 0, ca_ttc: 0, ca_ht: 0, tva: 0,
    pourboires: 0, pourboires_carte: 0, pourboires_cash: 0,
    carte: 0, cash: 0, perte: 0, couverts: 0,
  }
  const filteredRows = (data?.rows ?? []).filter(
    (r) => methodFilter === 'tous' || r.mode_paiement === methodFilter,
  )

  const exportCSV = () => {
    const headers = ['Date', 'Heure', 'Table', 'Client', 'Plats', 'Total HT', 'TVA 10%', 'Total TTC', 'Pourboire', 'Paiement']
    const csvRows = [
      headers.join(';'),
      ...filteredRows.map((r) => [
        r.date, r.heure, r.table, r.client,
        `"${r.plats.replace(/"/g, '""')}"`,
        r.total_ht.toFixed(2), r.tva.toFixed(2), r.total_ttc.toFixed(2),
        r.pourboire.toFixed(2), r.mode_paiement,
      ].join(';')),
      '',
      `TOTAL;;;;;${totals.ca_ht.toFixed(2)};${totals.tva.toFixed(2)};${totals.ca_ttc.toFixed(2)};${totals.pourboires.toFixed(2)};`,
      '',
      `Pourboires par carte (à redistribuer);;;;;;;;;${totals.pourboires_carte.toFixed(2)} MAD`,
      `Pourboires cash (pris par serveurs);;;;;;;;;${totals.pourboires_cash.toFixed(2)} MAD`,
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
    const jspdfModule    = await import('jspdf')
    const autotableModule = await import('jspdf-autotable')
    const jsPDF     = jspdfModule.default
    const autoTable = autotableModule.default

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const restoName = restaurantName ?? 'Restaurant'

    doc.setFontSize(16); doc.setFont('helvetica', 'bold')
    doc.text(`Rapport de comptabilité — ${restoName}`, 14, 15)

    doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.setTextColor(120)
    doc.text(`Du ${from.toLocaleDateString('fr-FR')} au ${to.toLocaleDateString('fr-FR')}`, 14, 22)

    doc.setTextColor(0); doc.setFont('helvetica', 'bold'); doc.setFontSize(11)
    doc.text('Résumé', 14, 32)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9)
    const resumeLines = [
      `Nombre de commandes : ${totals.nb_commandes}`,
      `Chiffre d'affaires TTC : ${totals.ca_ttc.toFixed(2)} MAD`,
      `Chiffre d'affaires HT : ${totals.ca_ht.toFixed(2)} MAD`,
      `TVA collectée (10%) : ${totals.tva.toFixed(2)} MAD`,
      `Pourboires par carte : ${totals.pourboires_carte.toFixed(2)} MAD (à redistribuer)`,
      `Pourboires total : ${totals.pourboires.toFixed(2)} MAD`,
      `Encaissé par carte : ${totals.carte.toFixed(2)} MAD`,
      `Encaissé en cash : ${totals.cash.toFixed(2)} MAD`,
      `Pertes : ${totals.perte.toFixed(2)} MAD`,
    ]
    resumeLines.forEach((line, i) => doc.text(line, 14, 38 + i * 5))

    autoTable(doc, {
      startY: 85,
      head: [['Date', 'Heure', 'Table', 'Client', 'Plats', 'HT', 'TVA', 'TTC', 'Pourboire', 'Paiement']],
      body: filteredRows.map((r) => [
        r.date, r.heure, r.table, r.client,
        r.plats.length > 35 ? r.plats.slice(0, 32) + '…' : r.plats,
        r.total_ht.toFixed(2), r.tva.toFixed(2), r.total_ttc.toFixed(2),
        r.pourboire.toFixed(2), r.mode_paiement,
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [200, 75, 49], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [247, 248, 250] },
      columnStyles: {
        0: { cellWidth: 20 }, 1: { cellWidth: 15 }, 2: { cellWidth: 20 }, 3: { cellWidth: 25 },
        5: { halign: 'right', cellWidth: 18 }, 6: { halign: 'right', cellWidth: 18 },
        7: { halign: 'right', cellWidth: 18 }, 8: { halign: 'right', cellWidth: 22 },
        9: { halign: 'center', cellWidth: 18 },
      },
    })

    const finalY = (doc as any).lastAutoTable?.finalY ?? 85
    doc.setFontSize(8); doc.setTextColor(150)
    doc.text(
      `Généré par Tableat le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
      14, finalY + 10,
    )

    doc.save(`comptabilite_${toInputDate(from)}_au_${toInputDate(to)}.pdf`)
  }

  const kpis = [
    { label: "Chiffre d'affaires TTC", value: formatPrice(totals.ca_ttc), sub: `sur ${totals.nb_commandes} commande${totals.nb_commandes > 1 ? 's' : ''}` },
    { label: 'TVA collectée (10%)',    value: formatPrice(totals.tva),    sub: `dont HT ${formatPrice(totals.ca_ht)}` },
    { label: 'Carte / Cash',           value: `${formatPrice(totals.carte)} / ${formatPrice(totals.cash)}`, sub: 'par mode de paiement' },
    { label: 'Pourboires',             value: formatPrice(totals.pourboires), sub: `dont ${formatPrice(totals.pourboires_carte)} par carte` },
    { label: 'Pertes',                 value: formatPrice(totals.perte),  sub: 'tables libérées impayées' },
  ]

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

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpis.map((kpi, i) => (
          <div key={i} className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
            <p className="text-xs text-[#99A1AF] font-medium mb-1">{kpi.label}</p>
            {loading
              ? <div className="h-8 w-32 bg-[#F7F8FA] rounded animate-pulse mt-1" />
              : <p className="text-xl font-black text-[#111828]">{kpi.value}</p>}
            <p className="text-xs mt-1 font-medium text-[#99A1AF]">{kpi.sub}</p>
          </div>
        ))}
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

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#F7F8FA] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F7F8FA] flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-[#111828]">Détail des commandes payées</p>
            <p className="text-xs text-[#99A1AF] mt-0.5">
              {filteredRows.length} commande{filteredRows.length > 1 ? 's' : ''} · TVA 10% pré-calculée
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center">
            <svg className="animate-spin w-6 h-6 text-[#C84B31] mx-auto" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-[#99A1AF] text-sm">Aucune commande sur cette période.</p>
            <p className="text-xs text-[#99A1AF]/60 mt-1">Ajustez la période ou le filtre.</p>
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
                  <td className="px-5 py-3 text-right text-[#111828]">{totals.pourboires.toFixed(2)}</td>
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
// Helpers
// ════════════════════════════════════════════════════════════════════════════

function percent(n: number, total: number): string {
  if (total === 0) return '0'
  return ((n / total) * 100).toFixed(0)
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

// PDF "Rapport de clôture du jour" — compact, imprimable A4 portrait
async function generateClosurePDF(params: {
  restaurantName: string
  businessDate: string
  closure: DailyClosure | null
  liveTotals: ComptaData['totaux']
}) {
  const jspdfModule = await import('jspdf')
  const jsPDF       = jspdfModule.default

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  // Header
  doc.setFontSize(18); doc.setFont('helvetica', 'bold')
  doc.text('Rapport de clôture', 14, 20)
  doc.setFontSize(11); doc.setFont('helvetica', 'normal'); doc.setTextColor(120)
  doc.text(params.restaurantName, 14, 27)
  doc.text(new Date(params.businessDate + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 14, 33)

  // Use closure if available, sinon totaux live
  const t = params.closure ?? {
    card_collected:   params.liveTotals.carte,
    cash_collected:   params.liveTotals.cash,
    total_collected:  params.liveTotals.carte + params.liveTotals.cash,
    tips_total:       params.liveTotals.pourboires,
    expected_revenue: params.liveTotals.ca_ttc,
    orders_count:     params.liveTotals.nb_commandes,
    covers_count:     params.liveTotals.couverts,
    write_off_amount: params.liveTotals.perte,
    discrepancy:      params.liveTotals.ca_ttc - (params.liveTotals.carte + params.liveTotals.cash) - params.liveTotals.perte,
    is_balanced:      Math.abs(params.liveTotals.ca_ttc - (params.liveTotals.carte + params.liveTotals.cash) - params.liveTotals.perte) < 5,
  }

  doc.setTextColor(0)

  // Statut
  const statusY = 45
  doc.setFillColor(t.is_balanced ? 220 : 254, t.is_balanced ? 240 : 243, t.is_balanced ? 220 : 199)
  doc.roundedRect(14, statusY, 182, 14, 2, 2, 'F')
  doc.setFontSize(11); doc.setFont('helvetica', 'bold')
  doc.setTextColor(t.is_balanced ? 40 : 120, t.is_balanced ? 120 : 80, 40)
  doc.text(t.is_balanced ? '✓ Caisse équilibrée' : '⚠ Écart détecté dans la caisse', 20, statusY + 9)

  // Bloc chiffres
  doc.setTextColor(0)
  doc.setFontSize(11); doc.setFont('helvetica', 'bold')
  doc.text('Encaissements', 14, 72)

  doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
  const lines = [
    ['Commandes payées',         `${t.orders_count} commande${t.orders_count > 1 ? 's' : ''}`],
    ['Couverts',                 `${t.covers_count}`],
    ['',                         ''],
    ['Encaissé par carte',       `${t.card_collected.toFixed(2)} MAD`],
    ['Encaissé en cash',         `${t.cash_collected.toFixed(2)} MAD`],
    ['TOTAL encaissé',           `${t.total_collected.toFixed(2)} MAD`],
    ['',                         ''],
    ['Pourboires (total)',       `${t.tips_total.toFixed(2)} MAD`],
    ['',                         ''],
    ['CA attendu (commandes)',   `${t.expected_revenue.toFixed(2)} MAD`],
    ['Pertes (write-off)',       `${t.write_off_amount.toFixed(2)} MAD`],
    ['ÉCART',                    `${t.discrepancy.toFixed(2)} MAD`],
  ]

  let y = 80
  for (const [label, val] of lines) {
    if (!label && !val) { y += 3; continue }
    const isTotal = label === 'TOTAL encaissé' || label === 'ÉCART'
    if (isTotal) { doc.setFont('helvetica', 'bold') } else { doc.setFont('helvetica', 'normal') }
    doc.text(label, 18, y)
    doc.text(val, 196, y, { align: 'right' })
    y += 6
  }

  // Notes manager si présent
  if (params.closure?.manager_notes) {
    y += 4
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11)
    doc.text('Notes du manager', 14, y); y += 6
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
    const split = doc.splitTextToSize(params.closure.manager_notes, 180)
    doc.text(split, 18, y)
  }

  // Footer
  doc.setFontSize(8); doc.setTextColor(150)
  doc.text(
    `Généré par Tableat le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
    14, 285,
  )

  doc.save(`cloture_${params.businessDate}.pdf`)
}
