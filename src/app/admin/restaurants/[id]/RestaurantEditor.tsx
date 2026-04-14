'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  updateRestaurantAction,
  deleteRestaurantAction,
} from './actions'

type Restaurant = {
  id: string
  name: string
  slug: string
  pack: number
  status: string
  created_at: string
}

const PACKS = [
  { v: 1, label: 'Essentiel', price: '299 MAD/mois' },
  { v: 2, label: 'Business',  price: '699 MAD/mois' },
  { v: 3, label: 'Premium',   price: '899 MAD/mois' },
]

const STATUSES = [
  { v: 'trial',    label: '🟡 Essai gratuit',  desc: 'Accès actif, période d\'essai' },
  { v: 'active',   label: '🟢 Actif',           desc: 'Accès actif, abonnement payant' },
  { v: 'inactive', label: '🔴 Inactif',          desc: 'Compte désactivé, plus d\'accès' },
]

export default function RestaurantEditor({
  restaurant,
}: {
  restaurant: Restaurant
  manager?: any   // gardé pour compatibilité avec la page parent
}) {
  const router = useRouter()

  const [name,   setName]   = useState(restaurant.name)
  const [slug,   setSlug]   = useState(restaurant.slug)
  const [pack,   setPack]   = useState(restaurant.pack ?? 1)
  const [status, setStatus] = useState(restaurant.status ?? 'trial')
  const [saving, setSaving] = useState(false)
  const [saved,  setSaved]  = useState(false)
  const [error,  setError]  = useState('')

  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting,      setDeleting]      = useState(false)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSaved(false)
    const result = await updateRestaurantAction(restaurant.id, { name, slug, pack, status })
    setSaving(false)
    if (result.error) { setError(result.error); return }
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  async function handleDelete() {
    setDeleting(true)
    await deleteRestaurantAction(restaurant.id)
    router.push('/admin')
  }

  return (
    <div className="flex flex-col gap-6">

      {/* ── Infos restaurant ── */}
      <form onSubmit={handleSave} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-5">
        <h2 className="text-white font-bold text-base">Informations restaurant</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5">Nom du restaurant</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5">Slug URL</label>
            <div className="flex items-center bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 gap-1">
              <span className="text-white/30 text-sm flex-shrink-0">tableat.ma/</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))}
                required
                className="flex-1 bg-transparent text-sm text-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Pack */}
        <div>
          <label className="block text-xs font-semibold text-white/50 mb-2">Pack</label>
          <div className="grid grid-cols-3 gap-2">
            {PACKS.map((p) => (
              <button
                key={p.v}
                type="button"
                onClick={() => setPack(p.v)}
                className={`py-3 px-3 rounded-2xl text-xs font-semibold border transition-all text-left ${
                  pack === p.v
                    ? 'bg-[#C84B31] border-[#C84B31] text-white'
                    : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20'
                }`}
              >
                <div className="font-bold">{p.label}</div>
                <div className="opacity-60 font-normal mt-0.5">{p.price}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Statut */}
        <div>
          <label className="block text-xs font-semibold text-white/50 mb-2">Statut & accès</label>
          <div className="flex flex-col gap-2">
            {STATUSES.map((s) => {
              const isSelected = status === s.v
              const borderColor = isSelected
                ? s.v === 'inactive' ? 'border-red-500/60 bg-red-500/10'
                  : s.v === 'active' ? 'border-emerald-500/60 bg-emerald-500/10'
                  : 'border-amber-500/60 bg-amber-500/10'
                : 'border-white/10 bg-white/5'
              return (
                <button
                  key={s.v}
                  type="button"
                  onClick={() => setStatus(s.v)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all ${borderColor}`}
                >
                  <span className={`text-sm font-semibold ${isSelected ? 'text-white' : 'text-white/40'}`}>
                    {s.label}
                  </span>
                  <span className={`text-xs ${isSelected ? 'text-white/60' : 'text-white/20'}`}>
                    {s.desc}
                  </span>
                </button>
              )
            })}
          </div>
          {status === 'inactive' && (
            <p className="text-red-400/80 text-xs mt-2 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
              </svg>
              Le manager ne pourra plus se connecter. Son compte est suspendu.
            </p>
          )}
        </div>

        {error && <p className="text-red-400 text-xs">{error}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#C84B31] text-white disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            ) : saved ? '✓ Sauvegardé' : 'Sauvegarder'}
          </button>
        </div>
      </form>

      {/* ── Zone de danger ── */}
      <div className="bg-red-500/5 border border-red-500/20 rounded-3xl p-6">
        <h2 className="text-red-400 font-bold text-base mb-1">Zone de danger</h2>
        <p className="text-white/30 text-xs mb-4">
          Suppression définitive. Toutes les tables, commandes et données seront effacées. Le compte Auth sera supprimé.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-red-500/40 text-red-400 hover:bg-red-500/10 transition-all"
          >
            Supprimer ce restaurant
          </button>
        ) : (
          <div className="flex items-center gap-3 flex-wrap">
            <p className="text-red-400 text-xs font-semibold">Irréversible. Tu confirmes ?</p>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-red-500 text-white disabled:opacity-50"
            >
              {deleting ? 'Suppression...' : 'Oui, supprimer'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 rounded-xl text-xs text-white/40 hover:text-white/60"
            >
              Annuler
            </button>
          </div>
        )}
      </div>

    </div>
  )
}
