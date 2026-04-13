'use client'
import { useState } from 'react'
import { useScrollReveal } from '@/hooks/useScrollReveal'

type DashboardTab = 'salle' | 'commandes' | 'cuisine'

export default function Hero() {
  useScrollReveal()
  const [activeTab, setActiveTab] = useState<DashboardTab>('salle')

  const tabs: { id: DashboardTab; label: string }[] = [
    { id: 'salle', label: 'Plan de salle' },
    { id: 'commandes', label: 'Commandes' },
    { id: 'cuisine', label: 'Vue cuisine' },
  ]

  return (
    <section className="pt-32 pb-24 px-6 bg-white overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-3xl">

          {/* Badge */}
          <div className="animate-fade-in-up inline-flex items-center gap-2 bg-[#F7F8FA] border border-[#99A1AF]/20 rounded-full px-4 py-1.5 text-sm text-[#99A1AF] mb-8">
            <span className="relative flex w-2 h-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C84B31] opacity-50" />
              <span className="relative inline-flex rounded-full w-2 h-2 bg-[#C84B31]" />
            </span>
            Disponible au Maroc — Casablanca, Marrakech, Agadir, Rabat
          </div>

          {/* Titre */}
          <h1 className="animate-fade-in-up delay-100 text-5xl md:text-6xl font-bold tracking-tight text-[#111828] leading-[1.1] mb-6">
            Le menu QR qui fait
            <br />
            <span className="text-[#C84B31]">commander à votre place.</span>
          </h1>

          {/* Sous-titre */}
          <p className="animate-fade-in-up delay-200 text-xl text-[#99A1AF] leading-relaxed mb-10 max-w-2xl">
            Vos clients scannent, commandent et paient depuis leur téléphone.
            Votre équipe reçoit les commandes en temps réel.
            Aucune application à télécharger.
          </p>

          {/* CTA */}
          <div className="animate-fade-in-up delay-300 flex flex-col sm:flex-row gap-4">
            <a
              href="#demo"
              className="btn-cta btn-arrow inline-flex items-center justify-center bg-[#C84B31] text-white px-8 py-4 rounded-xl text-base font-semibold"
            >
              Demander une démo gratuite
              <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
            <a
              href="#comment-ca-marche"
              className="btn-secondary inline-flex items-center justify-center border border-[#99A1AF]/30 text-[#111828] px-8 py-4 rounded-xl text-base font-medium hover:bg-[#F7F8FA]"
            >
              Voir comment ça marche
            </a>
          </div>

          {/* Social proof */}
          <p className="animate-fade-in-up delay-400 mt-8 text-sm text-[#99A1AF]">
            Conçu pour les restaurants, cafés et hôtels mid/haut de gamme · Prêt pour la World Cup 2030
          </p>
        </div>

        {/* Mockup dashboard — floating + interactif */}
        <div className="mt-16 animate-float">
          <div className="relative rounded-2xl bg-[#111828] overflow-hidden shadow-2xl shadow-[#111828]/30">

            {/* Barre fenêtre */}
            <div className="bg-[#111828]/80 border-b border-white/10 px-5 py-3 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400/80" />
              <div className="w-3 h-3 rounded-full bg-yellow-400/80" />
              <div className="w-3 h-3 rounded-full bg-green-400/80" />
              <span className="ml-4 text-xs text-[#99A1AF]">app.tableat.ma — Dashboard restaurant</span>
            </div>

            {/* Onglets interactifs */}
            <div className="flex items-center gap-1 px-5 pt-4 pb-0">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-all duration-200 cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white/10 text-white'
                      : 'text-[#99A1AF] hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Contenu des onglets */}
            <div className="p-5 md:p-6 min-h-[260px]">

              {/* Plan de salle */}
              {activeTab === 'salle' && (
                <div className="animate-fade-in-up grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 bg-white/5 rounded-xl p-5">
                    <p className="text-[#99A1AF] text-xs font-semibold uppercase tracking-wider mb-4">Plan de salle · 8 tables</p>
                    <div className="grid grid-cols-4 gap-2 md:gap-3">
                      {[
                        { label: 'T1', color: 'bg-green-500', status: 'En cours' },
                        { label: 'T2', color: 'bg-white/10', status: 'Libre' },
                        { label: 'T3', color: 'bg-orange-400', status: 'À servir' },
                        { label: 'T4', color: 'bg-[#C84B31]', status: 'Cash' },
                        { label: 'T5', color: 'bg-green-500', status: 'En cours' },
                        { label: 'T6', color: 'bg-white/10', status: 'Libre' },
                        { label: 'T7', color: 'bg-white/10', status: 'Libre' },
                        { label: 'T8', color: 'bg-green-500', status: 'En cours' },
                      ].map((t) => (
                        <div key={t.label} className="flex flex-col items-center gap-1.5 group cursor-default">
                          <div className={`w-10 h-10 ${t.color} rounded-lg flex items-center justify-center text-white text-xs font-bold transition-transform duration-200 group-hover:scale-110`}>
                            {t.label}
                          </div>
                          <span className="text-[#99A1AF] text-[10px]">{t.status}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-5 flex items-center gap-4 pt-4 border-t border-white/5">
                      {[
                        { dot: 'bg-green-500', label: 'En cours' },
                        { dot: 'bg-orange-400', label: 'À servir' },
                        { dot: 'bg-[#C84B31]', label: 'Cash' },
                        { dot: 'bg-white/20', label: 'Libre' },
                      ].map((l) => (
                        <div key={l.label} className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${l.dot}`} />
                          <span className="text-[#99A1AF] text-[10px]">{l.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-5">
                    <p className="text-[#99A1AF] text-xs font-semibold uppercase tracking-wider mb-3">Ce soir</p>
                    <div className="flex flex-col gap-3">
                      {[
                        { label: 'Chiffre d\'affaires', value: '2 840 MAD', color: 'text-green-400' },
                        { label: 'Commandes', value: '17', color: 'text-white' },
                        { label: 'Panier moyen', value: '167 MAD', color: 'text-white' },
                        { label: 'Tables actives', value: '5 / 8', color: 'text-orange-400' },
                      ].map((s) => (
                        <div key={s.label} className="flex items-center justify-between">
                          <span className="text-[#99A1AF] text-xs">{s.label}</span>
                          <span className={`text-xs font-bold ${s.color}`}>{s.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Commandes */}
              {activeTab === 'commandes' && (
                <div className="animate-fade-in-up grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white/5 rounded-xl p-5">
                    <p className="text-[#99A1AF] text-xs font-semibold uppercase tracking-wider mb-3">Commandes actives</p>
                    <div className="flex flex-col gap-2">
                      {[
                        { table: 'Table 1', plats: ['Tajine agneau × 2', 'Salade marocaine × 1'], status: 'En préparation', statusColor: 'text-orange-400' },
                        { table: 'Table 3', plats: ['Couscous royal × 3'], status: 'Prête à servir', statusColor: 'text-green-400' },
                        { table: 'Table 5', plats: ['Pastilla poulet × 1', 'Harira × 2'], status: 'Reçue', statusColor: 'text-blue-400' },
                      ].map((c, i) => (
                        <div key={i} className="bg-white/5 hover:bg-white/10 transition-colors rounded-lg px-3 py-3 cursor-default">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-white text-xs font-semibold">{c.table}</span>
                            <span className={`text-[10px] font-semibold ${c.statusColor}`}>{c.status}</span>
                          </div>
                          {c.plats.map((p, pi) => (
                            <p key={pi} className="text-[#99A1AF] text-[11px]">{p}</p>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-5">
                    <p className="text-[#99A1AF] text-xs font-semibold uppercase tracking-wider mb-3">Alertes</p>
                    <div className="flex flex-col gap-2.5">
                      {[
                        { icon: '🔔', msg: 'Table 2 appelle le serveur', time: 'Il y a 1 min', urgent: true },
                        { icon: '💵', msg: 'Table 4 — Cash à encaisser', time: 'Il y a 3 min', urgent: true },
                        { icon: '✅', msg: 'Table 6 — Paiement confirmé', time: 'Il y a 8 min', urgent: false },
                      ].map((a, i) => (
                        <div key={i} className={`flex items-start gap-3 rounded-lg px-3 py-2.5 ${a.urgent ? 'bg-[#C84B31]/15' : 'bg-white/5'}`}>
                          <span className="text-sm">{a.icon}</span>
                          <div>
                            <p className={`text-xs font-medium ${a.urgent ? 'text-white' : 'text-[#99A1AF]'}`}>{a.msg}</p>
                            <p className="text-[10px] text-[#99A1AF]/60 mt-0.5">{a.time}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Vue cuisine */}
              {activeTab === 'cuisine' && (
                <div className="animate-fade-in-up">
                  <div className="bg-white/5 rounded-xl p-5">
                    <p className="text-[#99A1AF] text-xs font-semibold uppercase tracking-wider mb-4">File de préparation</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {[
                        { table: 'Table 1', plats: ['Tajine agneau × 2', 'Salade × 1'], note: 'Sans harissa pour T1', status: 'new', statusLabel: 'Nouvelle' },
                        { table: 'Table 3', plats: ['Couscous royal × 3'], note: '', status: 'prep', statusLabel: 'En préparation' },
                        { table: 'Table 8', plats: ['Pastilla × 1', 'Harira × 2'], note: 'Bien chaud SVP', status: 'ready', statusLabel: 'Prête ✓' },
                      ].map((cmd, i) => (
                        <div key={i} className={`rounded-xl p-4 border transition-all duration-200 cursor-pointer hover:scale-[1.02] ${
                          cmd.status === 'new' ? 'border-blue-400/30 bg-blue-400/5' :
                          cmd.status === 'prep' ? 'border-orange-400/30 bg-orange-400/5' :
                          'border-green-400/30 bg-green-400/5'
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-white text-sm font-bold">{cmd.table}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              cmd.status === 'new' ? 'bg-blue-400/20 text-blue-400' :
                              cmd.status === 'prep' ? 'bg-orange-400/20 text-orange-400' :
                              'bg-green-400/20 text-green-400'
                            }`}>{cmd.statusLabel}</span>
                          </div>
                          {cmd.plats.map((p, pi) => (
                            <p key={pi} className="text-[#99A1AF] text-xs">{p}</p>
                          ))}
                          {cmd.note && (
                            <p className="text-[10px] text-[#C84B31] mt-2 italic">📝 {cmd.note}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
