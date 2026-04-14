'use client'
import { useState, useMemo, useEffect, useCallback } from 'react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { cn, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'
import { useRestaurant } from '@/hooks/useRestaurant'
import { getAnalyticsDataAction, type AnalyticsData } from './actions'

type Shortcut = { label: string; days: number }
const SHORTCUTS: Shortcut[] = [
  { label: 'Hier', days: 1 },
  { label: '7 jours', days: 7 },
  { label: '14 jours', days: 14 },
  { label: '30 jours', days: 30 },
  { label: '3 mois', days: 90 },
]

function toInputDate(d: Date) { return d.toISOString().split('T')[0] }
function fromInputDate(s: string) { return new Date(s + 'T00:00:00') }

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#111828] border border-white/10 rounded-xl px-4 py-3 text-xs shadow-xl">
      <p className="text-[#99A1AF] mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-white font-semibold">
          {p.dataKey === 'ca' ? formatPrice(p.value) : `${p.value} commandes`}
        </p>
      ))}
    </div>
  )
}

export default function AnalyticsPage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''

  const today = new Date()
  const defaultFrom = new Date(); defaultFrom.setDate(today.getDate() - 6)

  const [from, setFrom]               = useState<Date>(defaultFrom)
  const [to, setTo]                   = useState<Date>(today)
  const [activeShortcut, setActiveShortcut] = useState<string>('7 jours')
  const [data, setData]               = useState<AnalyticsData | null>(null)
  const [loadingData, setLoadingData] = useState(false)

  const fetchData = useCallback(async () => {
    if (!restaurantId) return
    setLoadingData(true)
    const result = await getAnalyticsDataAction(restaurantId, toInputDate(from), toInputDate(to))
    setData(result)
    setLoadingData(false)
  }, [restaurantId, from, to])

  useEffect(() => { fetchData() }, [fetchData])

  const applyShortcut = (sc: Shortcut) => {
    const end = new Date()
    const start = new Date(); start.setDate(end.getDate() - (sc.days - 1))
    setFrom(start); setTo(end)
    setActiveShortcut(sc.label)
  }

  const chartData = useMemo(() => {
    if (!data?.daily.length) return []
    return data.daily.map((d) => ({
      day: new Date(d.date + 'T00:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
      ca: d.ca,
      commandes: d.commandes,
    }))
  }, [data])

  const totals = data?.totals ?? { ca: 0, orders: 0, card: 0, cash: 0 }
  const avgBasket = totals.orders > 0 ? Math.round(totals.ca / totals.orders) : 0
  const nbJours = Math.round((to.getTime() - from.getTime()) / 86400000) + 1
  const total = totals.card + totals.cash
  const cardPct = total > 0 ? Math.round((totals.card / total) * 100) : 50
  const cashPct = 100 - cardPct

  const isLoading = loadingRest || loadingData

  const kpis = [
    { label: 'Chiffre d\'affaires', value: formatPrice(totals.ca), sub: `sur ${nbJours} jour${nbJours > 1 ? 's' : ''}`, positive: totals.ca > 0 },
    { label: 'Commandes', value: totals.orders.toString(), sub: `sur ${nbJours} jour${nbJours > 1 ? 's' : ''}`, positive: null },
    { label: 'Panier moyen', value: `${avgBasket} MAD`, sub: 'par commande', positive: null },
    { label: 'Carte / Cash', value: total > 0 ? `${cardPct}% / ${cashPct}%` : '— / —', sub: 'répartition paiements', positive: null },
  ]

  return (
    <div className="flex flex-col min-h-full">
      <Header title="Analytics" subtitle="Performances de votre restaurant" />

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

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi, i) => (
            <div key={i} className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
              <p className="text-xs text-[#99A1AF] font-medium mb-1">{kpi.label}</p>
              {isLoading
                ? <div className="h-8 w-24 bg-[#F7F8FA] rounded animate-pulse mt-1" />
                : <p className="text-2xl font-black text-[#111828]">{kpi.value}</p>}
              <p className={cn('text-xs mt-1 font-medium', kpi.positive ? 'text-green-500' : 'text-[#99A1AF]')}>
                {kpi.sub}
              </p>
            </div>
          ))}
        </div>

        {/* Message si aucune donnée */}
        {!isLoading && totals.orders === 0 && (
          <div className="bg-white rounded-2xl border border-[#F7F8FA] p-10 text-center">
            <p className="text-[#99A1AF] text-sm">Aucune commande payée sur cette période.</p>
            <p className="text-xs text-[#99A1AF]/60 mt-1">Les données apparaîtront dès que vos premiers clients commanderont.</p>
          </div>
        )}

        {/* Graphique CA */}
        {!isLoading && chartData.length > 0 && (
          <div className="bg-white rounded-2xl p-6 border border-[#F7F8FA]">
            <p className="text-sm font-bold text-[#111828] mb-1">Chiffre d'affaires</p>
            <p className="text-xs text-[#99A1AF] mb-6">
              {from.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} → {to.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCA" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C84B31" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#C84B31" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F7F8FA" />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#99A1AF' }} axisLine={false} tickLine={false}
                  interval={Math.max(0, Math.floor(chartData.length / 7) - 1)} />
                <YAxis tick={{ fontSize: 10, fill: '#99A1AF' }} axisLine={false} tickLine={false}
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="ca" stroke="#C84B31" strokeWidth={2} fill="url(#gradCA)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {!isLoading && totals.orders > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Heures de pointe */}
            <div className="bg-white rounded-2xl p-6 border border-[#F7F8FA]">
              <p className="text-sm font-bold text-[#111828] mb-1">Heures de pointe</p>
              <p className="text-xs text-[#99A1AF] mb-6">Commandes par heure</p>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={data?.peakHours ?? []} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F7F8FA" vertical={false} />
                  <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#99A1AF' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#99A1AF' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="orders" fill="#C84B31" radius={[4, 4, 0, 0]} opacity={0.85} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Top plats */}
            <div className="bg-white rounded-2xl p-6 border border-[#F7F8FA]">
              <p className="text-sm font-bold text-[#111828] mb-1">Plats les plus commandés</p>
              <p className="text-xs text-[#99A1AF] mb-5">Sur la période sélectionnée</p>
              {data?.topDishes.length ? (
                <div className="flex flex-col gap-3">
                  {data.topDishes.map((dish, i) => {
                    const pct = Math.round((dish.orders / data.topDishes[0].orders) * 100)
                    return (
                      <div key={i}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-[#111828] font-medium truncate max-w-[55%]">{dish.name}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-[#99A1AF]">{dish.orders} cmd</span>
                            <span className="text-xs font-semibold text-[#111828]">{formatPrice(dish.revenue)}</span>
                          </div>
                        </div>
                        <div className="h-1.5 bg-[#F7F8FA] rounded-full overflow-hidden">
                          <div className="h-full bg-[#C84B31] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-[#99A1AF] text-sm text-center py-8">Aucune donnée</p>
              )}
            </div>
          </div>
        )}

        {/* Ventilation carte / cash */}
        {!isLoading && total > 0 && (
          <div className="bg-white rounded-2xl p-6 border border-[#F7F8FA]">
            <p className="text-sm font-bold text-[#111828] mb-1">Ventilation paiements</p>
            <p className="text-xs text-[#99A1AF] mb-6">Carte vs Cash sur la période sélectionnée</p>
            <div className="flex items-center gap-8">
              <div className="relative w-28 h-28 flex-shrink-0">
                <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                  <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#F7F8FA" strokeWidth="3" />
                  <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#C84B31" strokeWidth="3"
                    strokeDasharray={`${cardPct} ${cashPct}`} strokeLinecap="round" />
                  <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#111828" strokeWidth="3"
                    strokeDasharray={`${cashPct} ${cardPct}`} strokeDashoffset={`-${cardPct}`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-black text-[#111828]">{cardPct}%</span>
                </div>
              </div>
              <div className="flex flex-col gap-3 flex-1">
                {[
                  { label: 'Carte bancaire', pct: cardPct, color: 'bg-[#C84B31]', amount: formatPrice(totals.card) },
                  { label: 'Cash', pct: cashPct, color: 'bg-[#111828]', amount: formatPrice(totals.cash) },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                        <span className="text-sm text-[#111828] font-medium">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-[#111828]">{item.pct}%</span>
                        <span className="text-xs text-[#99A1AF]">{item.amount}</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-[#F7F8FA] rounded-full">
                      <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
