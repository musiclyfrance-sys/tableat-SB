'use client'
import { useState } from 'react'

type Tab = 'salle' | 'cuisine' | 'analytics'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'salle',    label: 'Plan de salle',  icon: 'M3 10h18M3 14h18M10 3v18M14 3v18' },
  { id: 'cuisine',  label: 'Vue cuisine',    icon: 'M12 6v6m0 0v6m0-6h6m-6 0H6' },
  { id: 'analytics',label: 'Analytics',      icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
]

export default function DashboardTabs() {
  const [active, setActive] = useState<Tab>('salle')

  return (
    <div className="relative rounded-2xl bg-[#111828] overflow-hidden shadow-2xl shadow-[#111828]/40">

      {/* Window bar */}
      <div className="bg-[#0d1420] border-b border-white/[0.06] px-5 py-3 flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-red-400/70" />
        <div className="w-3 h-3 rounded-full bg-yellow-400/70" />
        <div className="w-3 h-3 rounded-full bg-green-400/70" />
        <span className="ml-4 text-[11px] text-[#99A1AF] font-medium">app.tableat.ma · Dashboard</span>
        <span className="ml-auto flex items-center gap-1.5 text-[10px] text-green-400 font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          En direct
        </span>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 px-5 pt-4">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActive(tab.id)}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-all duration-200 cursor-pointer ${
              active === tab.id
                ? 'bg-white/10 text-white'
                : 'text-[#99A1AF] hover:text-white hover:bg-white/5'
            }`}
            aria-pressed={active === tab.id}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
            </svg>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-5 min-h-[280px] sm:min-h-[320px]">

        {/* Plan de salle */}
        {active === 'salle' && (
          <div className="animate-fade-in grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 bg-white/[0.04] rounded-xl p-5">
              <p className="text-[#99A1AF] text-[10px] font-bold uppercase tracking-widest mb-4">
                Plan de salle · 8 tables
              </p>
              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { label: 'T1', color: 'bg-green-500',     status: 'En cours' },
                  { label: 'T2', color: 'bg-white/10',      status: 'Libre' },
                  { label: 'T3', color: 'bg-orange-400',    status: 'À servir' },
                  { label: 'T4', color: 'bg-[#C84B31]',     status: 'Cash' },
                  { label: 'T5', color: 'bg-green-500',     status: 'En cours' },
                  { label: 'T6', color: 'bg-blue-400',      status: 'Nouvelle' },
                  { label: 'T7', color: 'bg-white/10',      status: 'Libre' },
                  { label: 'T8', color: 'bg-amber-400',     status: 'En prépa' },
                ].map((t) => (
                  <div key={t.label} className="flex flex-col items-center gap-1.5 group">
                    <div className={`w-11 h-11 ${t.color} rounded-xl flex items-center justify-center text-white text-xs font-bold transition-transform duration-200 group-hover:scale-110 shadow-lg`}>
                      {t.label}
                    </div>
                    <span className="text-[#99A1AF] text-[9px] font-medium">{t.status}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-white/[0.06] flex flex-wrap gap-3">
                {[
                  { dot: 'bg-green-500',  label: 'En cours' },
                  { dot: 'bg-orange-400', label: 'À servir' },
                  { dot: 'bg-[#C84B31]', label: 'Cash' },
                  { dot: 'bg-white/20',  label: 'Libre' },
                ].map((l) => (
                  <div key={l.label} className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${l.dot}`} />
                    <span className="text-[#99A1AF] text-[10px]">{l.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white/[0.04] rounded-xl p-5">
              <p className="text-[#99A1AF] text-[10px] font-bold uppercase tracking-widest mb-4">Ce soir</p>
              <div className="flex flex-col gap-3.5">
                {[
                  { label: "Chiffre d'affaires", value: '2 840 MAD', color: 'text-green-400' },
                  { label: 'Commandes',           value: '17',        color: 'text-white' },
                  { label: 'Panier moyen',        value: '167 MAD',   color: 'text-white' },
                  { label: 'Tables actives',      value: '5 / 8',     color: 'text-orange-400' },
                ].map((s) => (
                  <div key={s.label} className="flex items-center justify-between">
                    <span className="text-[#99A1AF] text-xs">{s.label}</span>
                    <span className={`text-xs font-bold ${s.color}`}>{s.value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.06]">
                <p className="text-[10px] text-[#99A1AF] uppercase tracking-wider mb-2 font-semibold">Alertes</p>
                <div className="flex flex-col gap-2">
                  {[
                    { icon: '🔔', msg: 'Table 6 appelle', urgent: true },
                    { icon: '💵', msg: 'T4 · Cash à encaisser', urgent: true },
                  ].map((a, i) => (
                    <div key={i} className={`flex items-center gap-2 text-[10px] rounded-lg px-2.5 py-2 ${a.urgent ? 'bg-[#C84B31]/15 text-white' : 'bg-white/5 text-[#99A1AF]'}`}>
                      <span>{a.icon}</span>
                      <span className="font-medium">{a.msg}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Vue cuisine */}
        {active === 'cuisine' && (
          <div className="animate-fade-in">
            <p className="text-[#99A1AF] text-[10px] font-bold uppercase tracking-widest mb-4">
              File de préparation · Mise à jour en temps réel
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { table: 'Table 1', plats: ['Tajine agneau × 2', 'Salade × 1'], note: 'Sans harissa', status: 'new',   label: 'Nouvelle',      border: 'border-blue-400/30 bg-blue-400/5',   badge: 'bg-blue-400/20 text-blue-400' },
                { table: 'Table 3', plats: ['Couscous royal × 3'],              note: '',             status: 'prep',  label: 'En préparation', border: 'border-orange-400/30 bg-orange-400/5',badge: 'bg-orange-400/20 text-orange-400' },
                { table: 'Table 8', plats: ['Pastilla × 1', 'Harira × 2'],     note: 'Bien chaud',   status: 'ready', label: 'Prête ✓',        border: 'border-green-400/30 bg-green-400/5', badge: 'bg-green-400/20 text-green-400' },
              ].map((cmd, i) => (
                <div key={i} className={`rounded-xl p-4 border ${cmd.border} transition-all duration-200 hover:scale-[1.02]`}>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-white text-sm font-bold">{cmd.table}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cmd.badge}`}>
                      {cmd.label}
                    </span>
                  </div>
                  {cmd.plats.map((p, pi) => (
                    <p key={pi} className="text-[#99A1AF] text-xs leading-relaxed">{p}</p>
                  ))}
                  {cmd.note && (
                    <p className="text-[10px] text-[#C84B31] mt-2 italic font-medium">📝 {cmd.note}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 bg-white/[0.04] rounded-xl p-4">
              <p className="text-[10px] text-[#99A1AF] uppercase tracking-wider font-semibold mb-2">Vue serveur · alertes</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: '🍽️ T3 prête à servir',        cls: 'bg-green-400/10 text-green-400 border-green-400/20' },
                  { label: '🔔 T6 appelle le serveur',     cls: 'bg-amber-400/10 text-amber-400 border-amber-400/20' },
                  { label: '✅ T1 commande confirmée',     cls: 'bg-white/10 text-white/50 border-white/10' },
                ].map((a, i) => (
                  <span key={i} className={`text-[10px] font-semibold px-3 py-1.5 rounded-lg border ${a.cls}`}>
                    {a.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Analytics */}
        {active === 'analytics' && (
          <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[#99A1AF] text-[10px] font-bold uppercase tracking-widest">
                Analytics · 30 derniers jours
              </p>
              <div className="flex gap-1">
                {['Hier', '7j', '30j', '3m'].map((sc) => (
                  <span key={sc} className={`px-2 py-1 rounded-md text-[10px] font-semibold ${sc === '30j' ? 'bg-white/15 text-white' : 'text-[#99A1AF]'}`}>
                    {sc}
                  </span>
                ))}
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
              {[
                { label: "Chiffre d'affaires", value: '84 200 MAD', color: 'text-green-400' },
                { label: 'Commandes',           value: '512',        color: 'text-white' },
                { label: 'Panier moyen',        value: '164 MAD',    color: 'text-white' },
                { label: 'Carte / Cash',        value: '63% / 37%',  color: 'text-[#C84B31]' },
              ].map((kpi, i) => (
                <div key={i} className="bg-white/[0.06] rounded-xl p-3">
                  <p className="text-[#99A1AF] text-[9px] mb-1 leading-tight">{kpi.label}</p>
                  <p className={`text-sm font-black ${kpi.color}`}>{kpi.value}</p>
                </div>
              ))}
            </div>

            {/* Mini graph (decorative) */}
            <div className="bg-white/[0.04] rounded-xl p-4 mb-3">
              <p className="text-[10px] text-[#99A1AF] mb-3 font-semibold">Chiffre d'affaires · tendance</p>
              <div className="flex items-end gap-1.5 h-16">
                {[40, 65, 45, 70, 55, 80, 60, 90, 75, 95, 70, 85, 100, 88].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-sm transition-all duration-500"
                    style={{
                      height: `${h}%`,
                      background: i === 13
                        ? '#C84B31'
                        : `rgba(200,75,49,${0.2 + (h / 100) * 0.5})`,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Top plats */}
            <div className="bg-white/[0.04] rounded-xl p-4">
              <p className="text-[10px] text-[#99A1AF] mb-3 font-semibold">Top 3 plats</p>
              <div className="flex flex-col gap-2.5">
                {[
                  { name: 'Tajine agneau pruneaux', pct: 100 },
                  { name: 'Couscous royal',         pct: 78 },
                  { name: 'Pastilla poulet',        pct: 61 },
                ].map((d, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-white font-medium">{d.name}</span>
                      <span className="text-[#99A1AF]">{d.pct} cmd</span>
                    </div>
                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#C84B31] rounded-full transition-all duration-700"
                        style={{ width: `${d.pct}%` }}
                      />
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
