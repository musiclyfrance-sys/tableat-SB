'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  updateRestaurantAction,
  updateManagerCredentialsAction,
  deleteRestaurantAction,
  repairManagerLinkAction,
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
  password_plain: string | null
} | null

// ── Composant ligne credential (lecture seule → crayon → édition) ─────────────
function CredentialRow({
  label, value, editing, type = 'text', placeholder,
  onEdit, onCancel, onChange, onSave, saving, saved,
}: {
  label: string
  value: string
  editing: boolean
  type?: 'email' | 'password' | 'text'
  placeholder?: string
  onEdit: () => void
  onCancel: () => void
  onChange: (v: string) => void
  onSave: () => void
  saving: boolean
  saved: boolean
}) {
  const [reveal, setReveal] = useState(false)
  const isPassword = type === 'password'

  return (
    <div>
      <label className="block text-xs font-semibold text-white/50 mb-1.5">{label}</label>

      {!editing ? (
        /* ── Mode lecture ── */
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 min-h-[42px]">
            {isPassword ? (
              <div className="flex items-center gap-2 flex-1">
                <span className="text-white/70 text-sm font-mono tracking-widest select-none">
                  {value ? (reveal ? value : '•'.repeat(Math.min(value.length, 16))) : (
                    <span className="text-white/20 text-xs font-sans tracking-normal">Non enregistré</span>
                  )}
                </span>
                {value && (
                  <button
                    type="button"
                    onClick={() => setReveal(!reveal)}
                    className="ml-auto text-white/25 hover:text-white/60 transition-colors"
                  >
                    {reveal ? (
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
                )}
              </div>
            ) : (
              <span className="text-white/70 text-sm">{value || <span className="text-white/20">—</span>}</span>
            )}
          </div>
          {/* Crayon */}
          <button
            type="button"
            onClick={onEdit}
            title="Modifier"
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/30 hover:text-white/70 hover:border-white/20 transition-all flex-shrink-0"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </button>
        </div>
      ) : (
        /* ── Mode édition ── */
        <div className="flex items-center gap-2">
          <input
            autoFocus
            type={isPassword && !reveal ? 'password' : 'text'}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="flex-1 px-3.5 py-2.5 rounded-xl text-sm text-white bg-white/5 border border-[#C84B31]/50 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/40 placeholder-white/20"
          />
          {isPassword && (
            <button type="button" onClick={() => setReveal(!reveal)}
              className="w-9 h-9 flex items-center justify-center rounded-xl border border-white/10 text-white/30 hover:text-white/60 flex-shrink-0">
              {reveal
                ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              }
            </button>
          )}
          {/* Sauvegarder */}
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#C84B31] text-white disabled:opacity-50 flex-shrink-0"
          >
            {saving ? '...' : saved ? '✓' : 'OK'}
          </button>
          {/* Annuler */}
          <button
            type="button"
            onClick={onCancel}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-white/10 text-white/30 hover:text-white/60 flex-shrink-0"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}

// ── Composant bouton réparation du lien manager ───────────────────────────────
function RepairLinkButton({ restaurantId, email }: { restaurantId: string; email: string }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [msg, setMsg] = useState('')

  const handleRepair = async () => {
    if (!email) { setMsg('Email manager manquant.'); setStatus('error'); return }
    setStatus('loading')
    const result = await repairManagerLinkAction(restaurantId, email)
    if (result.success) {
      setStatus('ok')
      setMsg('Lien réparé ! Le manager peut maintenant créer des tables.')
    } else {
      setStatus('error')
      setMsg(result.error ?? 'Erreur inconnue.')
    }
  }

  return (
    <div className="mt-4 pt-4 border-t border-[#F7F8FA]/10">
      <p className="text-xs text-white/30 mb-2">Si le manager ne peut pas accéder à son espace :</p>
      <button
        onClick={handleRepair}
        disabled={status === 'loading'}
        className="flex items-center gap-2 px-4 py-2.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-xl text-sm font-semibold hover:bg-amber-500/20 transition-colors disabled:opacity-50"
      >
        {status === 'loading' ? (
          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
        ) : '🔧'}
        {status === 'loading' ? 'Réparation…' : 'Réparer le lien manager'}
      </button>
      {msg && (
        <p className={`mt-2 text-xs font-medium ${status === 'ok' ? 'text-green-400' : 'text-red-400'}`}>
          {status === 'ok' ? '✓ ' : '⚠️ '}{msg}
        </p>
      )}
    </div>
  )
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
  manager,
}: {
  restaurant: Restaurant
  manager: Manager
}) {
  const router = useRouter()

  // ── Infos restaurant
  const [name,   setName]   = useState(restaurant.name)
  const [slug,   setSlug]   = useState(restaurant.slug)
  const [pack,   setPack]   = useState(restaurant.pack ?? 1)
  const [status, setStatus] = useState(restaurant.status ?? 'trial')
  const [savingInfo, setSavingInfo] = useState(false)
  const [savedInfo,  setSavedInfo]  = useState(false)
  const [infoError,  setInfoError]  = useState('')

  // ── Credentials manager
  const [email,    setEmail]    = useState(manager?.email ?? '')
  const [password, setPassword] = useState(manager?.password_plain ?? '')
  const [editingEmail, setEditingEmail] = useState(false)
  const [editingPwd,   setEditingPwd]   = useState(false)
  const [savingCreds, setSavingCreds] = useState(false)
  const [savedCreds,  setSavedCreds]  = useState(false)
  const [credsError,  setCredsError]  = useState('')

  // ── Suppression
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting,      setDeleting]      = useState(false)

  // ── Sauvegarder infos + statut ──────────────────────────────────────────────
  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault()
    setSavingInfo(true)
    setInfoError('')
    setSavedInfo(false)

    const result = await updateRestaurantAction(restaurant.id, { name, slug, pack, status })
    setSavingInfo(false)
    if (result.error) { setInfoError(result.error); return }
    setSavedInfo(true)
    setTimeout(() => setSavedInfo(false), 2500)
  }

  // ── Supprimer restaurant ────────────────────────────────────────────────────
  async function handleDelete() {
    setDeleting(true)
    await deleteRestaurantAction(restaurant.id)
    router.push('/admin')
  }

  return (
    <div className="flex flex-col gap-6">

      {/* ── BLOC 1 : Infos restaurant ── */}
      <form onSubmit={handleSaveInfo} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-5">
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

        {/* Statut — avec explication de l'impact */}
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

        {infoError && <p className="text-red-400 text-xs">{infoError}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingInfo}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#C84B31] text-white disabled:opacity-50 flex items-center gap-2"
          >
            {savingInfo ? (
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            ) : savedInfo ? '✓ Sauvegardé' : 'Sauvegarder'}
          </button>
        </div>
      </form>

      {/* ── BLOC 2 : Accès manager (email + mot de passe) ── */}
      <div className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-5">
        <div>
          <h2 className="text-white font-bold text-base">Accès manager</h2>
          <p className="text-white/30 text-xs mt-1">
            Identifiants pour se connecter sur tableat.ma/login — seul toi peux les voir et les modifier.
          </p>
        </div>

        {/* Email */}
        <CredentialRow
          label="Email"
          value={email}
          editing={editingEmail}
          onEdit={() => { setEditingEmail(true); setEditingPwd(false) }}
          onCancel={() => { setEditingEmail(false); setEmail(manager?.email ?? '') }}
          onChange={setEmail}
          type="email"
          onSave={async () => {
            setSavingCreds(true); setCredsError('')
            const r = await updateManagerCredentialsAction(restaurant.id, email, '')
            setSavingCreds(false)
            if (r.error) { setCredsError(r.error); return }
            setEditingEmail(false); setSavedCreds(true); setTimeout(() => setSavedCreds(false), 2500)
          }}
          saving={savingCreds}
          saved={savedCreds}
        />

        {/* Mot de passe */}
        <CredentialRow
          label="Mot de passe"
          value={password}
          editing={editingPwd}
          onEdit={() => { setEditingPwd(true); setEditingEmail(false) }}
          onCancel={() => { setEditingPwd(false); setPassword(manager?.password_plain ?? '') }}
          onChange={setPassword}
          type="password"
          placeholder={!manager?.password_plain ? '(non enregistré — définis-en un nouveau)' : undefined}
          onSave={async () => {
            if (password.length < 8) { setCredsError('Minimum 8 caractères.'); return }
            setSavingCreds(true); setCredsError('')
            const r = await updateManagerCredentialsAction(restaurant.id, email, password)
            setSavingCreds(false)
            if (r.error) { setCredsError(r.error); return }
            setEditingPwd(false); setSavedCreds(true); setTimeout(() => setSavedCreds(false), 2500)
          }}
          saving={savingCreds}
          saved={savedCreds}
        />

        {credsError && <p className="text-red-400 text-xs -mt-2">{credsError}</p>}

        <RepairLinkButton restaurantId={restaurant.id} email={email} />
      </div>

      {/* ── BLOC 3 : Zone danger ── */}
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
