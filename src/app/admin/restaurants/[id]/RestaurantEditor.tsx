'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateRestaurantAction, updateManagerCredentialsAction, deleteRestaurantAction } from './actions'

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
  password_plain: string | null
}

const PACKS = [
  { v: 1, label: 'Essentiel', price: '349 MAD/mois' },
  { v: 2, label: 'Business',  price: '899 MAD/mois' },
  { v: 3, label: 'Signature', price: '1499 MAD/mois' },
]

const STATUSES = [
  { v: 'trial',    label: '🟡 Essai gratuit', desc: "Accès actif, période d'essai" },
  { v: 'active',   label: '🟢 Actif',          desc: 'Accès actif, abonnement payant' },
  { v: 'inactive', label: '🔴 Inactif',         desc: 'Compte désactivé, plus d\'accès' },
]

export default function RestaurantEditor({
  restaurant,
  manager,
}: {
  restaurant: Restaurant
  manager?: Manager
}) {
  const router = useRouter()

  // ── Infos restaurant ────────────────────────────────────────────────────────
  const [name,   setName]   = useState(restaurant.name)
  const [slug,   setSlug]   = useState(restaurant.slug)
  const [pack,   setPack]   = useState(restaurant.pack ?? 1)
  const [status, setStatus] = useState(restaurant.status ?? 'trial')
  const [savingInfo, setSavingInfo] = useState(false)
  const [savedInfo,  setSavedInfo]  = useState(false)
  const [infoError,  setInfoError]  = useState('')

  // ── Credentials ─────────────────────────────────────────────────────────────
  const [email,       setEmail]       = useState(manager?.email ?? '')
  const [password,    setPassword]    = useState(manager?.password_plain ?? '')
  const [showPwd,     setShowPwd]     = useState(false)
  const [savingCreds, setSavingCreds] = useState(false)
  const [savedCreds,  setSavedCreds]  = useState(false)
  const [credsError,  setCredsError]  = useState('')

  // ── Suppression ─────────────────────────────────────────────────────────────
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting,      setDeleting]      = useState(false)

  // ── Sauvegarder infos ───────────────────────────────────────────────────────
  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault()
    setSavingInfo(true); setInfoError(''); setSavedInfo(false)
    const result = await updateRestaurantAction(restaurant.id, { name, slug, pack, status })
    setSavingInfo(false)
    if (result.error) { setInfoError(result.error); return }
    setSavedInfo(true)
    setTimeout(() => setSavedInfo(false), 2500)
  }

  // ── Sauvegarder credentials ─────────────────────────────────────────────────
  async function handleSaveCreds(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) { setCredsError('Email obligatoire.'); return }
    setSavingCreds(true); setCredsError(''); setSavedCreds(false)
    const result = await updateManagerCredentialsAction(restaurant.id, email.trim(), password)
    setSavingCreds(false)
    if (result.error) { setCredsError(result.error); return }
    setSavedCreds(true)
    setTimeout(() => setSavedCreds(false), 3000)
  }

  // ── Supprimer ───────────────────────────────────────────────────────────────
  async function handleDelete() {
    setDeleting(true)
    await deleteRestaurantAction(restaurant.id)
    router.push('/admin')
  }

  return (
    <div className="flex flex-col gap-6">

      {/* ── BLOC 1 : Infos restaurant ─────────────────────────────────────────── */}
      <form onSubmit={handleSaveInfo} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-5">
        <h2 className="text-white font-bold text-base">Informations restaurant</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5">Nom du restaurant</label>
            <input
              type="text" value={name} onChange={(e) => setName(e.target.value)} required
              className="w-full px-3.5 py-2.5 rounded-xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 mb-1.5">Slug URL</label>
            <div className="flex items-center bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 gap-1">
              <span className="text-white/30 text-sm flex-shrink-0">tableat.ma/</span>
              <input
                type="text" value={slug}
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
              <button key={p.v} type="button" onClick={() => setPack(p.v)}
                className={`py-3 px-3 rounded-2xl text-xs font-semibold border transition-all text-left ${
                  pack === p.v ? 'bg-[#C84B31] border-[#C84B31] text-white' : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20'
                }`}>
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
              const sel = status === s.v
              const bg  = sel
                ? s.v === 'inactive' ? 'border-red-500/60 bg-red-500/10'
                  : s.v === 'active' ? 'border-emerald-500/60 bg-emerald-500/10'
                  : 'border-amber-500/60 bg-amber-500/10'
                : 'border-white/10 bg-white/5'
              return (
                <button key={s.v} type="button" onClick={() => setStatus(s.v)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all ${bg}`}>
                  <span className={`text-sm font-semibold ${sel ? 'text-white' : 'text-white/40'}`}>{s.label}</span>
                  <span className={`text-xs ${sel ? 'text-white/60' : 'text-white/20'}`}>{s.desc}</span>
                </button>
              )
            })}
          </div>
          {status === 'inactive' && (
            <p className="text-red-400/80 text-xs mt-2">⚠️ Le manager ne pourra plus se connecter.</p>
          )}
        </div>

        {infoError && <p className="text-red-400 text-xs">{infoError}</p>}
        <div className="flex justify-end">
          <button type="submit" disabled={savingInfo}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#C84B31] text-white disabled:opacity-50 flex items-center gap-2">
            {savingInfo
              ? <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
              : null}
            {savingInfo ? 'Sauvegarde…' : savedInfo ? '✓ Sauvegardé' : 'Sauvegarder'}
          </button>
        </div>
      </form>

      {/* ── BLOC 2 : Accès manager ────────────────────────────────────────────── */}
      <form onSubmit={handleSaveCreds} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-white font-bold text-base">Accès manager</h2>
          <p className="text-white/30 text-xs mt-1">
            Identifiants de connexion — modifiables à tout moment. Le changement s'applique immédiatement.
          </p>
        </div>

        {/* Email */}
        <div>
          <label className="block text-xs font-semibold text-white/50 mb-1.5">Adresse email</label>
          <input
            type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="email@restaurant.com" required
            className="w-full px-3.5 py-2.5 rounded-xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50 placeholder-white/20"
          />
        </div>

        {/* Mot de passe */}
        <div>
          <label className="block text-xs font-semibold text-white/50 mb-1.5">Mot de passe</label>
          <div className="relative">
            <input
              type={showPwd ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={manager?.password_plain ? '••••••••' : 'Définir un mot de passe…'}
              className="w-full px-3.5 py-2.5 pr-10 rounded-xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50 placeholder-white/20"
            />
            <button type="button" onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
              {showPwd
                ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              }
            </button>
          </div>
          {!manager?.password_plain && (
            <p className="text-white/25 text-xs mt-1">Aucun mot de passe enregistré pour ce compte.</p>
          )}
        </div>

        {credsError && <p className="text-red-400 text-xs">{credsError}</p>}

        <div className="flex items-center justify-between pt-1">
          <p className="text-white/20 text-xs">Min. 6 caractères pour le mot de passe</p>
          <button type="submit" disabled={savingCreds}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#C84B31] text-white disabled:opacity-50 flex items-center gap-2">
            {savingCreds
              ? <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
              : null}
            {savingCreds ? 'Sauvegarde…' : savedCreds ? '✓ Sauvegardé' : 'Sauvegarder'}
          </button>
        </div>
      </form>

      {/* ── BLOC 3 : Zone de danger ───────────────────────────────────────────── */}
      <div className="bg-red-500/5 border border-red-500/20 rounded-3xl p-6">
        <h2 className="text-red-400 font-bold text-base mb-1">Zone de danger</h2>
        <p className="text-white/30 text-xs mb-4">
          Suppression définitive. Toutes les tables, commandes et données seront effacées.
        </p>
        {!confirmDelete ? (
          <button type="button" onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-red-500/40 text-red-400 hover:bg-red-500/10 transition-all">
            Supprimer ce restaurant
          </button>
        ) : (
          <div className="flex items-center gap-3 flex-wrap">
            <p className="text-red-400 text-xs font-semibold">Irréversible. Tu confirmes ?</p>
            <button type="button" onClick={handleDelete} disabled={deleting}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-red-500 text-white disabled:opacity-50">
              {deleting ? 'Suppression...' : 'Oui, supprimer'}
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 rounded-xl text-xs text-white/40 hover:text-white/60">
              Annuler
            </button>
          </div>
        )}
      </div>

    </div>
  )
}
