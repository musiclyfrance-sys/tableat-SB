'use client'
import { useState } from 'react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { cn, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'

const PERIOD_OPTIONS = ['7 jours', '30 jours', 'Ce mois']

const revenueData7 = [
  { day: 'Lun', ca: 3200, commandes: 18 },
  { day: 'Mar', ca: 2800, commandes: 14 },
  { day: 'Mer', ca: 4100, commandes: 22 },
  { day: 'Jeu', ca: 3750, commandes: 19 },
  { day: 'Ven', ca: 5200, commandes: 28 },
  { day: 'Sam', ca: 6800, commandes: 36 },
  { day: 'Dim', ca: 4780, commandes: 23 },
]

const revenueData30 = Array.from({ length: 30 }, (_, i) => ({
  day: `${i + 1}`,
  ca: Math.floor(2500 + Math.random() * 4500),
  commandes: Math.floor(12 + Math.random() * 30),
}))

const topDishes = [
  { name: 'Couscous royal', orders: 142, revenue: 19880 },
  { name: 'Tajine agneau pruneaux', orders: 118, revenue: 14160 },
  { name: 'Pastilla au poulet', orders: 96, revenue: 12480 },
  { name: 'Mechoui d\'agneau', orders: 74, revenue: 13320 },
  { name: 'Brochettes de kefta', orders: 68, revenue: 5780 },
  { name: 'Harira', orders: 211, revenue: 7385 },
]

const peakHours = [
  { hour: '11h', orders: 3 },
  { hour: '12h', orders: 12 },
  { hour: '13h', orders: 18 },
  { hour: '14h', orders: 14 },
  { hour: '15h', orders: 6 },
  { hour: '16h', orders: 4 },
  { hour: '17h', orders: 5 },
  { hour: '18h', orders: 8 },
  { hour: '19h', orders: 16 },
  { hour: '20h', orders: 26 },
  { hour: '21h', orders: 28 },
  { hour: '22h', orders: 20 },
  { hour: '23h', orders: 9 },
]

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#111828] border border-white/10 rounded-xl px-4 py-3 text-xs shadow-xl">
      <p className="text-[#99A1AF] mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-white font-semibold">
          {p.name === 'ca' ? formatPrice(p.value) : `${p.value} commandes`}
        </p>
      ))}
    </div>
  )
}

export default function AnalyticsPage() {
  const [period, setPeriod] = useState('7 jours')
  const data = period === '7 jours' ? revenueData7 : revenueData30

  const totalCA = data.reduce((s, d) => s + d.ca, 0)
  const totalOrders = data.reduce((s, d) => s + d.commandes, 0)
  const avgBasket = totalOrders > 0 ? Math.round(totalCA / totalOrders) : 0

  const kpis = [
    { label: 'Chiffre d\'affaires', value: formatPrice(totalCA), sub: `sur ${period}`, positive: true },
    { label: 'Commandes', value: totalOrders.toString(), sub: `sur ${period}`, positive: null },
    { label: 'Panier moyen', value: `${avgBasket} MAD`, sub: 'par commande', positive: null },
    { label: 'Taux de pourboire', value: '34%', sub: 'des commandes', positive: null },
  ]

  return (
    <div className="flex flex-col min-h-full">
      <Header title="Analytics" subtitle="Performances de votre restaurant" />

      <div className="p-6 md:p-8 flex flex-col gap-6">

        {/* Sélecteur de période */}
        <div className="flex items-center gap-2">
          {PERIOD_OPTIONS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150',
                period === p
                  ? 'bg-[#111828] text-white'
                  : 'bg-white border border-[#F7F8FA] text-[#99A1AF] hover:text-[#111828] hover:border-[#99A1AF]/30'
              )}
            >
              {p}
            </button>
          ))}
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi, i) => (
            <div key={i} className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
              <p className="text-xs text-[#99A1AF] font-medium mb-1">{kpi.label}</p>
              <p className="text-2xl font-black text-[#111828]">{kpi.value}</p>
              <p className={cn('text-xs mt-1 font-medium', kpi.positive ? 'text-green-500' : 'text-[#99A1AF]')}>
                {kpi.sub}
              </p>
            </div>
          ))}
        </div>

        {/* Graphique CA */}
        <div className="bg-white rounded-2xl p-6 border border-[#F7F8FA]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-sm font-bold text-[#111828]">Chiffre d'affaires</p>
              <p className="text-xs text-[#99A1AF] mt-0.5">Évolution sur {period}</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradCA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C84B31" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#C84B31" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F7F8FA" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#99A1AF' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#99A1AF' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="ca" stroke="#C84B31" strokeWidth={2} fill="url(#gradCA)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Heures de pointe */}
          <div className="bg-white rounded-2xl p-6 border border-[#F7F8FA]">
            <p className="text-sm font-bold text-[#111828] mb-1">Heures de pointe</p>
            <p className="text-xs text-[#99A1AF] mb-6">Nombre de commandes par heure</p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={peakHours} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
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
            <p className="text-xs text-[#99A1AF] mb-5">Sur les 30 derniers jours</p>
            <div className="flex flex-col gap-3">
              {topDishes.map((dish, i) => {
                const maxOrders = topDishes[0].orders
                const pct = Math.round((dish.orders / maxOrders) * 100)
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-[#111828] font-medium truncate max-w-[60%]">{dish.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#99A1AF]">{dish.orders} cmd</span>
                        <span className="text-xs font-semibold text-[#111828]">{formatPrice(dish.revenue)}</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-[#F7F8FA] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#C84B31] rounded-full transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Ventilation carte / cash */}
        <div className="bg-white rounded-2xl p-6 border border-[#F7F8FA]">
          <p className="text-sm font-bold text-[#111828] mb-1">Ventilation paiements</p>
          <p className="text-xs text-[#99A1AF] mb-6">Carte vs Cash sur {period}</p>
          <div className="flex items-center gap-8">
            <div className="flex flex-col items-center">
              <div className="relative w-28 h-28">
                <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                  <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#F7F8FA" strokeWidth="3" />
                  <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#C84B31" strokeWidth="3"
                    strokeDasharray="62 38" strokeLinecap="round" />
                  <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#111828" strokeWidth="3"
                    strokeDasharray="38 62" strokeDashoffset="-62" strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-black text-[#111828]">62%</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-3 flex-1">
              {[
                { label: 'Carte bancaire', pct: 62, color: 'bg-[#C84B31]', amount: formatPrice(totalCA * 0.62) },
                { label: 'Cash', pct: 38, color: 'bg-[#111828]', amount: formatPrice(totalCA * 0.38) },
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

      </div>
    </div>
  )
}
