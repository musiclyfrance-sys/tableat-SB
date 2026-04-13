'use client'
import { useState } from 'react'

type FormState = 'idle' | 'loading' | 'success' | 'error'

export default function DemoForm() {
  const [state, setState] = useState<FormState>('idle')
  const [form, setForm] = useState({
    name: '', restaurant: '', city: '', phone: '', email: '', pack: '',
  })

  const cities = ['Casablanca', 'Marrakech', 'Agadir', 'Rabat', 'Tanger', 'Fès', 'Autre']
  const packs = ['Essentiel — 299 MAD/mois', 'Business — 699 MAD/mois', 'Premium — 899 MAD/mois', 'Je ne sais pas encore']

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setState('loading')
    try {
      const res = await fetch('/api/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      setState(res.ok ? 'success' : 'error')
    } catch {
      setState('error')
    }
  }

  if (state === 'success') {
    return (
      <section id="demo" className="py-24 px-6 bg-white">
        <div className="max-w-2xl mx-auto text-center">
          <div className="w-16 h-16 bg-[#C84B31]/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-[#111828] mb-4">Demande envoyée ✓</h2>
          <p className="text-[#99A1AF] text-lg">
            On vous recontacte dans les 24h pour organiser votre démo personnalisée.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section id="demo" className="py-24 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">

          {/* Texte gauche */}
          <div>
            <p className="text-sm font-semibold text-[#C84B31] uppercase tracking-wider mb-3">Démo gratuite</p>
            <h2 className="text-4xl font-bold text-[#111828] leading-tight mb-6">
              Voyez Tableat
              <br />en action.
            </h2>
            <p className="text-[#99A1AF] leading-relaxed mb-8">
              On vous prépare une démo personnalisée pour votre restaurant en 30 minutes.
              Si ça vous convient, on crée votre compte et vous êtes opérationnel en 24h.
            </p>
            <div className="flex flex-col gap-4">
              {[
                'Démo 100% gratuite, sans engagement',
                'Setup complet inclus en Pack Premium',
                'Disponible à Casablanca, Marrakech, Agadir, Rabat',
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 text-sm text-[#99A1AF]">
                  <div className="w-5 h-5 bg-[#C84B31]/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-3 h-3 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  {item}
                </div>
              ))}
            </div>
          </div>

          {/* Formulaire */}
          <form onSubmit={handleSubmit} className="bg-[#F7F8FA] rounded-2xl p-8 flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#111828] mb-1.5">Votre prénom *</label>
                <input type="text" required value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Ahmed"
                  className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#111828] mb-1.5">Nom du restaurant *</label>
                <input type="text" required value={form.restaurant}
                  onChange={e => setForm({ ...form, restaurant: e.target.value })}
                  placeholder="Le Jardin"
                  className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#111828] mb-1.5">Ville *</label>
              <select required value={form.city}
                onChange={e => setForm({ ...form, city: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
              >
                <option value="">Choisir une ville</option>
                {cities.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#111828] mb-1.5">Téléphone *</label>
                <input type="tel" required value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="+212 6XX XXX XXX"
                  className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#111828] mb-1.5">Email *</label>
                <input type="email" required value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="contact@restaurant.ma"
                  className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#111828] mb-1.5">Pack qui vous intéresse</label>
              <select value={form.pack}
                onChange={e => setForm({ ...form, pack: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
              >
                <option value="">Choisir un pack</option>
                {packs.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            {state === 'error' && (
              <p className="text-[#C84B31] text-sm">Une erreur s&apos;est produite. Réessayez ou contactez-nous directement.</p>
            )}

            <button type="submit" disabled={state === 'loading'}
              className="w-full bg-[#C84B31] text-white py-4 rounded-xl text-sm font-semibold hover:bg-[#a83a23] transition-colors disabled:opacity-60"
            >
              {state === 'loading' ? 'Envoi en cours...' : 'Demander ma démo gratuite →'}
            </button>

            <p className="text-xs text-[#99A1AF] text-center">On vous recontacte dans les 24h. Aucun engagement.</p>
          </form>
        </div>
      </div>
    </section>
  )
}
