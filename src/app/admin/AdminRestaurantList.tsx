'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Restaurant } from '@/lib/supabase/queries'

const PACK_LABELS: Record<number, string> = { 1: 'Essentiel', 2: 'Business', 3: 'Premium' }
const PACK_COLORS: Record<number, string> = {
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

export default function AdminRestaurantList({ restaurants }: { restaurants: Restaurant[] }) {
  const [list, setList]     = useState(restaurants)
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState<string | null>(null)

  const filtered = list.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.slug.toLowerCase().includes(search.toLowerCase())
  )

  async function updateField(id: string, field: string, value: string | number) {
    setSaving(id)
    const supabase = createClient() as any
    await supabase.from('restaurants').update({ [field]: value }).eq('id', id)
    setList((prev) => prev.map((r) => r.id === id ? { ...r, [field]: value } : r))
    setSaving(null)
  }

  if (list.length === 0) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-2xl px-6 py-16 text-center">
        <p className="text-white/30 text-sm">Aucun restaurant pour l'instant.</p>
        <p className="text-white/20 text-xs mt-1">Créez votre premier client avec le bouton ci-dessus.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Recherche */}
      <input
        type="text"
        placeholder="Rechercher un restaurant..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-sm px-4 py-2.5 rounded-xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50 placeholder-white/20 mb-2"
      />

      {filtered.map((r) => (
        <div key={r.id} className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4">
          {/* Infos */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-white font-semibold text-sm truncate">{r.name}</h3>
              {saving === r.id && (
                <svg className="animate-spin w-3 h-3 text-white/30 flex-shrink-0" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
              )}
            </div>
            <p className="text-white/30 text-xs font-mono">{r.slug}.tableat.ma</p>
          </div>

          {/* Pack selector */}
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={r.pack ?? 1}
              onChange={(e) => updateField(r.id, 'pack', Number(e.target.value))}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border-0 outline-none cursor-pointer ${PACK_COLORS[r.pack ?? 1]} bg-transparent`}
            >
              <option value={1} className="bg-[#111828] text-white">Pack 1 — Essentiel · 299 MAD</option>
              <option value={2} className="bg-[#111828] text-white">Pack 2 — Business · 699 MAD</option>
              <option value={3} className="bg-[#111828] text-white">Pack 3 — Premium · 899 MAD</option>
            </select>

            {/* Status selector */}
            <select
              value={r.status ?? 'trial'}
              onChange={(e) => updateField(r.id, 'status', e.target.value)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border-0 outline-none cursor-pointer ${STATUS_COLORS[r.status ?? 'trial']} bg-transparent`}
            >
              <option value="trial"    className="bg-[#111828] text-white">Essai</option>
              <option value="active"   className="bg-[#111828] text-white">Actif</option>
              <option value="inactive" className="bg-[#111828] text-white">Inactif</option>
            </select>

            {/* Lien menu client */}
            <a
              href={`https://${r.slug}.tableat.ma`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-white/30 hover:text-white/60 transition-colors px-2 py-1.5"
            >
              ↗ Menu
            </a>
          </div>
        </div>
      ))}
    </div>
  )
}
