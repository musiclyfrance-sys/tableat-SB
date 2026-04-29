'use client'
import { useState } from 'react'
import Link from 'next/link'
import type { Restaurant } from '@/lib/supabase/queries'

const PACK_LABELS: Record<number, string>  = { 1: 'Essentiel · 349 MAD', 2: 'Business · 899 MAD', 3: 'Signature · 1499 MAD' }
const PACK_COLORS: Record<number, string>  = {
  1: 'bg-white/10 text-white/60',
  2: 'bg-blue-500/20 text-blue-300',
  3: 'bg-amber-500/20 text-amber-300',
}
const STATUS_LABELS: Record<string, string> = { active: 'Actif', trial: 'Essai', inactive: 'Inactif' }
const STATUS_COLORS: Record<string, string> = {
  active:   'bg-emerald-500/20 text-emerald-400',
  trial:    'bg-amber-500/20 text-amber-400',
  inactive: 'bg-red-500/20 text-red-400',
}

export default function AdminRestaurantList({ restaurants }: { restaurants: (Restaurant & { managerEmail?: string })[] }) {
  const [search, setSearch] = useState('')

  const filtered = restaurants.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.slug.toLowerCase().includes(search.toLowerCase()) ||
    (r.managerEmail ?? '').toLowerCase().includes(search.toLowerCase())
  )

  if (restaurants.length === 0) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-2xl px-6 py-16 text-center">
        <p className="text-white/30 text-sm">Aucun restaurant pour l'instant.</p>
        <p className="text-white/20 text-xs mt-1">Créez votre premier client avec le bouton ci-dessus.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        type="text"
        placeholder="Rechercher par nom, slug ou email..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-sm px-4 py-2.5 rounded-xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50 placeholder-white/20 mb-2"
      />

      {filtered.map((r) => (
        <Link
          key={r.id}
          href={`/admin/restaurants/${r.id}`}
          className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-white/20 hover:bg-white/8 transition-all group cursor-pointer"
        >
          {/* Infos principales */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-white font-semibold text-sm group-hover:text-[#C84B31] transition-colors">
                {r.name}
              </h3>
            </div>
            <p className="text-white/30 text-xs font-mono">{r.slug}.tableat.ma</p>
            {r.managerEmail && (
              <p className="text-white/25 text-xs mt-0.5">{r.managerEmail}</p>
            )}
          </div>

          {/* Badges pack + statut */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-xl ${PACK_COLORS[r.pack ?? 1]}`}>
              Pack {r.pack ?? 1} — {PACK_LABELS[r.pack ?? 1]}
            </span>
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-xl ${STATUS_COLORS[r.status ?? 'trial']}`}>
              {STATUS_LABELS[r.status ?? 'trial']}
            </span>
            <svg className="w-4 h-4 text-white/20 group-hover:text-white/50 transition-colors ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </Link>
      ))}
    </div>
  )
}
