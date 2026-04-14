// ============================================================
// TABLEAT — Créer un nouveau restaurant (super-admin)
// ============================================================
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function NewRestaurantPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    name:     '',
    slug:     '',
    email:    '',
    password: '',
    pack:     1,
    status:   'trial',
  })

  function set(field: string, value: string | number) {
    setForm((f) => ({ ...f, [field]: value }))
    // Auto-génère le slug depuis le nom
    if (field === 'name') {
      const slug = (value as string)
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 30)
      setForm((f) => ({ ...f, name: value as string, slug }))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const res = await fetch('https://tableat.ma/api/admin/create-restaurant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Erreur lors de la création.')
        return
      }

      setSuccess(`Restaurant créé ! URL : ${form.slug}.tableat.ma — Email envoyé à ${form.email}`)
      setTimeout(() => router.push('/admin'), 2500)
    } catch {
      setError('Erreur réseau.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#111828] px-4 py-10">
      <div className="max-w-lg mx-auto">
        {/* Back */}
        <Link href="/admin" className="inline-flex items-center gap-2 text-white/40 hover:text-white/70 text-sm mb-8 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Retour
        </Link>

        <h1 className="text-white text-2xl font-bold mb-2">Nouveau restaurant</h1>
        <p className="text-white/40 text-sm mb-8">Crée le compte, Supabase Auth + accès dashboard.</p>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">

            {/* Nom */}
            <div>
              <label className="block text-sm font-semibold text-white/70 mb-2">Nom du restaurant</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Le Riad Zitoun"
                required
                className="w-full px-4 py-3.5 rounded-2xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50 placeholder-white/20"
              />
            </div>

            {/* Slug */}
            <div>
              <label className="block text-sm font-semibold text-white/70 mb-2">
                Slug URL
                <span className="text-white/30 font-normal ml-2">← généré auto, modifiable</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 gap-0">
                  <span className="text-white/30 text-sm flex-shrink-0">tableat.ma/</span>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))}
                    placeholder="leriad"
                    required
                    className="flex-1 bg-transparent text-sm text-white focus:outline-none placeholder-white/20"
                  />
                </div>
              </div>
              <p className="text-white/20 text-xs mt-1.5">Menu client : <span className="font-mono">{form.slug || 'leriad'}.tableat.ma</span></p>
            </div>

            {/* Email manager */}
            <div>
              <label className="block text-sm font-semibold text-white/70 mb-2">Email du manager</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="manager@leriad.ma"
                required
                className="w-full px-4 py-3.5 rounded-2xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50 placeholder-white/20"
              />
            </div>

            {/* Mot de passe initial */}
            <div>
              <label className="block text-sm font-semibold text-white/70 mb-2">Mot de passe initial</label>
              <input
                type="text"
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                placeholder="Minimum 8 caractères"
                required
                minLength={8}
                className="w-full px-4 py-3.5 rounded-2xl text-sm text-white bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/50 placeholder-white/20"
              />
              <p className="text-white/20 text-xs mt-1.5">Le manager pourra le changer depuis ses paramètres.</p>
            </div>

            {/* Pack */}
            <div>
              <label className="block text-sm font-semibold text-white/70 mb-2">Pack</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { v: 1, label: 'Essentiel', price: '299 MAD' },
                  { v: 2, label: 'Business',  price: '699 MAD' },
                  { v: 3, label: 'Premium',   price: '899 MAD' },
                ].map((p) => (
                  <button
                    key={p.v}
                    type="button"
                    onClick={() => set('pack', p.v)}
                    className={`py-3 rounded-2xl text-xs font-semibold border transition-all ${
                      form.pack === p.v
                        ? 'bg-[#C84B31] border-[#C84B31] text-white'
                        : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20'
                    }`}
                  >
                    <div>{p.label}</div>
                    <div className="opacity-60 font-normal">{p.price}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Statut */}
            <div>
              <label className="block text-sm font-semibold text-white/70 mb-2">Statut initial</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { v: 'trial',  label: 'Essai gratuit' },
                  { v: 'active', label: 'Actif (payant)' },
                ].map((s) => (
                  <button
                    key={s.v}
                    type="button"
                    onClick={() => set('status', s.v)}
                    className={`py-3 rounded-2xl text-xs font-semibold border transition-all ${
                      form.status === s.v
                        ? 'bg-white/10 border-white/30 text-white'
                        : 'bg-white/5 border-white/10 text-white/40 hover:border-white/20'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            {success && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3">
                <p className="text-emerald-400 text-sm">{success}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#C84B31] text-white py-4 rounded-2xl font-bold text-sm shadow-lg shadow-[#C84B31]/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
            >
              {loading ? (
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
              ) : (
                <>
                  Créer le restaurant
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
