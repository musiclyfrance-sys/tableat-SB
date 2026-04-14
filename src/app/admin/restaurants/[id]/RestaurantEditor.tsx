'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  updateRestaurantAction,
  updateManagerEmailAction,
  resetPasswordAction,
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

type Manager = {
  email: string
  name: string
} | null

const PACKS = [
  { v: 1, label: 'Essentiel', price: '299 MAD/mois' },
  { v: 2, label: 'Business',  price: '699 MAD/mois' },
  { v: 3, label: 'Premium',   price: '899 MAD/mois' },
]

const STATUSES = [
  { v: 'trial',    label: 'Essai gratuit', color: 'amber' },
  { v: 'active',   label: 'Actif',         color: 'emerald' },
  { v: 'inactive', label: 'Inactif',       color: 'red' },
]

function SaveBtn({ loading, saved }: { loading: boolean; saved: boolean }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#C84B31] text-white disabled:opacity-50 flex items-center gap-2 transition-all"
    >
      {loading ? (
        <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      ) : saved ? '✓ Sauvegardé' : 'Sauvegarder'}
    </button>
  )
}

export default function RestaurantEditor({
  restaurant,
  manager,
}: {
  restaurant: Restaurant
  manager: Manager
}) {
  const router = useRouter()

  // Infos générales
  const [name, setName]   = useState(restaurant.name)
  const [slug, setSlug]   = useState(restaurant.slug)
  const [pack, setPack]   = useState(restaurant.pack ?? 1)
  const [status, setStatus] = useState(restaurant.status ?? 'trial')
  const [savingInfo, setSavingInfo]   = useState(false)
  const [savedInfo, setSavedInfo]     = useState(false)
  const [infoError, setInfoError]     = useState('')

  // Email manager
  const [email, setEmail]       = useState(manager?.email ?? '')
  const [savingEmail, setSavingEmail] = useState(false)
  const [savedEmail, setSavedEmail]   = useState(false)
  const [emailError, setEmailError]   = useState('')

  // Mot de passe
  const [newPassword, setNewPassword] = useState('')
  const [showPwd, setShowPwd]         = useState(false)
  const [savingPwd, setSavingPwd]     = useState(false)
  const [savedPwd, setSavedPwd]       = useState(false)
  const [pwdError, setPwdError]       = useState('')

  // Suppression
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting]           = useState(false)

  // ── Sauvegarder infos générales ──────────────────────────────────────────────
  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault()
    setSavingInfo(true)
    setInfoError('')
    const result = await updateRestaurantAction(restaurant.id, { name, slug, pack, status })
    setSavingInfo(false)
    if (result.error) { setInfoError(result.error); return }
    setSavedInfo(true)
    setTimeout(() => setSavedInfo(false), 2000)
  }

  // ── Sauvegarder email ─────────────────────────────────────────────────────
  async function handleSaveEmail(e: React.FormEvent) {
    e.preventDefault()
    setSavingEmail(true)
    setEmailError('')
    const result = await updateManagerEmailAction(restaurant.id, email)
    setSavingEmail(false)
    if (result.error) { setEmailError(result.error); return }
    setSavedEmail(true)
    setTimeout(() => setSavedEmail(false), 2000)
  }

  // ── Reset mot de passe ────────────────────────────────────────────────────
  async function handleResetPwd(e: React.FormEvent) {
    e.preventDefault()
    setSavingPwd(true)
    setPwdError('')
    const result = await resetPasswordAction(restaurant.id, newPassword)
    setSavingPwd(false)
    if (result.error) { setPwdError(result.error); return }
    setSavedPwd(true)
    setNewPassword('')
    setTimeout(() => setSavedPwd(false), 2000)
  }

  // ── Supprimer restaurant ──────────────────────────────────────────────────
  async function handleDelete() {
    setDeleting(true)
    await deleteRestaurantAction(restaurant.id)
    router.push('/admin')
  }

  return (
    <div className="flex flex-col gap-6">

      {/* ── BLOC 1 : Informations générales ── */}
      <form onSubmit={handleSaveInfo} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-5">
        <h2 className="text-white font-bold text-base">Informations générales</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Nom */}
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

          {/* Slug */}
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
            <p className="text-white/20 text-xs mt-1">Menu : <span className="font-mono">{slug}.tableat.ma</span></p>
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
                className={`py-3 px-2 rounded-2xl text-xs font-semibold border transition-all text-left ${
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
          <label className="block text-xs font-semibold text-white/50 mb-2">Statut</label>
          <div className="flex gap-2 flex-wrap">
            {STATUSES.map((s) => {
              const isActive = status === s.v
              const colors: Record<string, string> = {
                amber:   isActive ? 'bg-amber-500/30 border-amber-500/60 text-amber-300'   : 'bg-white/5 border-white/10 text-white/40',
                emerald: isActive ? 'bg-emerald-500/30 border-emerald-500/60 text-emerald-300' : 'bg-white/5 border-white/10 text-white/40',
                red:     isActive ? 'bg-red-500/30 border-red-500/60 text-red-300'         : 'bg-white/5 border-white/10 text-white/40',
              }
              return (
                <button
                  key={s.v}
                  type="button"
                  onClick={() => setStatus(s.v)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${colors[s.color]}`}
                >
                  {s.label}
                </button>
              )
            })}
          </div>
        </div>

        {infoError && <p className="text-red-400 text-xs">{infoError}</p>}

        <div className="flex justify-end">
          <SaveBtn loading={savingInfo} saved={savedInfo} />
        </div>
      </form>

      {/* ── BLOC 2 : Email manager ── */}
      <form onSubmit={handleSaveEmail} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-4">
        <h2 className="text-white font-bold text-base">Email du manager</h2>
        <p className="text-white/30 text-xs -mt-2">C'est l'email utilisé pour se connecter sur tableat.ma/login</p>

        <div className="flex gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="flex-1 px-3.5 py-2.5 rounded-xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50"
          />
          <SaveBtn loading={savingEmail} saved={savedEmail} />
        </div>

        {emailError && <p className="text-red-400 text-xs">{emailError}</p>}
      </form>

      {/* ── BLOC 3 : Mot de passe ── */}
      <form onSubmit={handleResetPwd} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-white font-bold text-base">Mot de passe manager</h2>
          <p className="text-white/30 text-xs mt-1">Supabase hashant les mots de passe, tu ne peux pas les voir — mais tu peux en définir un nouveau à tout moment.</p>
        </div>

        <div className="flex gap-3">
          <div className="flex-1 relative">
            <input
              type={showPwd ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nouveau mot de passe (min. 8 caractères)"
              minLength={8}
              required
              className="w-full px-3.5 py-2.5 pr-10 rounded-xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50 placeholder-white/20"
            />
            <button
              type="button"
              onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
            >
              {showPwd ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
          <SaveBtn loading={savingPwd} saved={savedPwd} />
        </div>

        {savedPwd && <p className="text-emerald-400 text-xs">✓ Mot de passe mis à jour.</p>}
        {pwdError && <p className="text-red-400 text-xs">{pwdError}</p>}
      </form>

      {/* ── BLOC 4 : Zone danger ── */}
      <div className="bg-red-500/5 border border-red-500/20 rounded-3xl p-6">
        <h2 className="text-red-400 font-bold text-base mb-1">Zone de danger</h2>
        <p className="text-white/30 text-xs mb-4">La suppression est définitive. Toutes les tables, commandes et données du restaurant seront effacées.</p>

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
            <p className="text-red-400 text-xs font-semibold">Tu es sûr ? Cette action est irréversible.</p>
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
