'use client'
import { useState, useEffect, useCallback } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'
import { useRestaurant } from '@/hooks/useRestaurant'
import { getComptabiliteDataAction, type ComptaData, type ComptaOrderRow } from './actions'

type Shortcut = { label: string; days: number }
const SHORTCUTS: Shortcut[] = [
  { label: "Aujourd'hui", days: 0 },
  { label: 'Hier', days: 1 },
  { label: '7 jours', days: 7 },
  { label: '30 jours', days: 30 },
  { label: 'Ce mois', days: -1 }, // cas spécial : 1er du mois → aujourd'hui
]

function toInputDate(d: Date) { return d.toISOString().split('T')[0] }
function fromInputDate(s: string) { return new Date(s + 'T00:00:00') }

export default function ComptabilitePage() {
  const { restaurant } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''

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

  // ── Export CSV (ouvre dans Excel/Google Sheets directement) ────────────────
  const exportCSV = () => {
    const headers = ['Date', 'Heure', 'Table', 'Client', 'Plats', 'Total HT', 'TVA 10%', 'Total TTC', 'Pourboire', 'Paiement']
    const csvRows = [
      headers.join(';'),
      ...filteredRows.map((r) => [
        r.date,
        r.heure,
        r.table,
        r.client,
        `"${r.plats.replace(/"/g, '""')}"`,
        r.total_ht.toFixed(2),
        r.tva.toFixed(2),
        r.total_ttc.toFixed(2),
        r.pourboire.toFixed(2),
        r.mode_paiement,
      ].join(';')),
      '', // ligne vide
      `TOTAL;;;;;${totals.ca_ht.toFixed(2)};${totals.tva.toFixed(2)};${totals.ca_ttc.toFixed(2)};${totals.pourboires.toFixed(2)};`,
      '', // ligne vide
      `Pourboires par carte (à redistribuer équitablement);;;;;;;;;${totals.pourboires_carte.toFixed(2)} MAD`,
      `Pourboires cash (pris directement par les serveurs);;;;;;;;;${totals.pourboires_cash.toFixed(2)} MAD`,
    ]
    const csv = '\ufeff' + csvRows.join('\n') // BOM pour Excel UTF-8
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `comptabilite_${toInputDate(from)}_au_${toInputDate(to)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // ── Export PDF ──────────────────────────────────────────────────────────────
  const exportPDF = async () => {
    const jspdfModule    = await import('jspdf')
    const autotableModule = await import('jspdf-autotable')
    const jsPDF      = jspdfModule.default
    const autoTable  = autotableModule.default

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const restoName = restaurant?.name ?? 'Restaurant'

    // Titre
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text(`Rapport de comptabilité — ${restoName}`, 14, 15)

    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(120)
    doc.text(`Du ${from.toLocaleDateString('fr-FR')} au ${to.toLocaleDateString('fr-FR')}`, 14, 22)

    // Résumé
    doc.setTextColor(0)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('Résumé', 14, 32)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    const resumeLines = [
      `Nombre de commandes : ${totals.nb_commandes}`,
      `Chiffre d'affaires TTC : ${totals.ca_ttc.toFixed(2)} MAD`,
      `Chiffre d'affaires HT : ${totals.ca_ht.toFixed(2)} MAD`,
      `TVA collectée (10%) : ${totals.tva.toFixed(2)} MAD`,
      `Pourboires par carte : ${totals.pourboires_carte.toFixed(2)} MAD  (à redistribuer équitablement)`,
      `Pourboires total (y compris cash) : ${totals.pourboires.toFixed(2)} MAD`,
      `Encaissé par carte : ${totals.carte.toFixed(2)} MAD`,
      `Encaissé en cash : ${totals.cash.toFixed(2)} MAD`,
      `Pertes (tables libérées impayées) : ${totals.perte.toFixed(2)} MAD`,
    ]
    resumeLines.forEach((line, i) => doc.text(line, 14, 38 + i * 5))

    // Tableau
    autoTable(doc, {
      startY: 85,
      head: [['Date', 'Heure', 'Table', 'Client', 'Plats', 'HT', 'TVA', 'TTC', 'Pourboire', 'Paiement']],
      body: filteredRows.map((r) => [
        r.date,
        r.heure,
        r.table,
        r.client,
        r.plats.length > 35 ? r.plats.slice(0, 32) + '…' : r.plats,
        r.total_ht.toFixed(2),
        r.tva.toFixed(2),
        r.total_ttc.toFixed(2),
        r.pourboire.toFixed(2),
        r.mode_paiement,
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [200, 75, 49], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [247, 248, 250] },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 15 },
        2: { cellWidth: 20 },
        3: { cellWidth: 25 },
        5: { halign: 'right', cellWidth: 18 },
        6: { halign: 'right', cellWidth: 18 },
        7: { halign: 'right', cellWidth: 18 },
        8: { halign: 'right', cellWidth: 22 },
        9: { halign: 'center', cellWidth: 18 },
      },
    })

    // Footer
    const finalY = (doc as any).lastAutoTable?.finalY ?? 85
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(
      `Généré par Tableat le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
      14,
      finalY + 10,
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
    <div className="flex flex-col min-h-full">
      <Header title="Comptabilité" subtitle="Rapport de caisse, TVA et exports" />

      <div className="p-6 md:p-8 flex flex-col gap-6">

        {/* Sélecteur de période */}
        <div className="bg-white rounded-2xl border border-[#F7F8FA] p-5">
          <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-4">Période</p>
          <div className="flex items-center gap-2 flex-wrap mb-4">
            {SHORTCUTS.map((sc) => (
              <button key={sc.label} onClick={() => applyShortcut(sc)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150',
                  activeShortcut === sc.label
                    ? 'bg-[#111828] text-white'
                    : 'bg-[#F7F8FA] text-[#99A1AF] hover:text-[#111828] hover:bg-[#99A1AF]/10'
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

        {/* KPIs — 5 cartes : 2 colonnes sur mobile, 3 sur tablette, 5 sur desktop */}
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

        {/* Zone export + filtre */}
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
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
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
