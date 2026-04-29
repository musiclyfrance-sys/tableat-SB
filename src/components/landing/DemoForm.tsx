'use client'
import { useState } from 'react'
import { useScrollReveal } from '@/hooks/useScrollReveal'

type FormState = 'idle' | 'loading' | 'success' | 'error'

export default function DemoForm() {
  useScrollReveal()
  const [state, setState] = useState<FormState>('idle')
  const [form, setForm] = useState({
    name: '', restaurant: '', city: '', phone: '', email: '', pack: '',
  })

  const cities = ['Casablanca', 'Marrakech', 'Agadir', 'Rabat', 'Tanger', 'Fès', 'Autre']
  const packs = ['Essentiel · 349 MAD/mois', 'Business · 899 MAD/mois', 'Signature · 1499 MAD/mois', 'Je ne sais pas encore']

  const inputClass = "w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 focus:border-[#C84B31]/40 bg-white transition-all duration-200"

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
        <div className="max-w-2xl mx-auto text-center animate-fade-in-up">
          <div className="w-20 h-20 bg-[#C84B31]/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="font-playfair text-3xl font-bold text-[#111828] mb-4">
            Bien reçu !
          </h1>
          <p className="text-[#99A1AF] text-lg leading-relaxed max-w-lg mx-auto">
            Nous vous rappelons d&apos;ici 24 heures.
            <br />
            <br />
            Tableat permet aux gens de payer en seulement <strong className="text-[#111828]">20 secondes chrono</strong>.
            Malheureusement, notre équipe ne sera pas en mesure de revenir aussi rapidement 😁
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
          <div className="reveal">
            <p className="text-sm font-semibold text-[#C84B31] uppercase tracking-wider mb-3">Démo gratuite</p>
            <h1 className="text-4xl font-bold text-[#111828] leading-tight mb-6">
              Voyez Tableat<br />en action.
            </h1>
            <p className="text-[#99A1AF] leading-relaxed mb-8">
              En 30 minutes, vous voyez Tableat sur un vrai menu, de vrais plats, de vraies tables. Si ça vous correspond, on crée votre compte le jour même et vous êtes opérationnel en 24h.
            </p>
            <div className="flex flex-col gap-4">
              {[
                { text: 'Démo 100% gratuite, sans engagement', icon: '✓' },
                { text: 'Installation et formation incluses en Pack Signature', icon: '✓' },
                { text: 'Disponible à Casablanca, Marrakech, Agadir, Rabat', icon: '✓' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 text-sm text-[#99A1AF] group">
                  <div className="w-6 h-6 bg-[#C84B31]/10 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-300 group-hover:bg-[#C84B31]/20">
                    <svg className="w-3.5 h-3.5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="group-hover:text-[#111828] transition-colors duration-300">{item.text}</span>
                </div>
              ))}
            </div>

            {/* Stats */}
            <div className="mt-12 grid grid-cols-3 gap-4 pt-8 border-t border-[#F7F8FA]">
              {[
                { value: '< 30min', label: 'Démo personnalisée' },
                { value: '24h', label: 'Mise en ligne' },
                { value: '0 MAD', label: 'Pour commencer' },
              ].map((stat, i) => (
                <div key={i} className="text-center">
                  <p className="text-2xl font-bold text-[#111828]">{stat.value}</p>
                  <p className="text-xs text-[#99A1AF] mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Formulaire */}
          <div className="reveal delay-200">
            <form onSubmit={handleSubmit} className="bg-[#F7F8FA] rounded-2xl p-8 flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#111828] mb-1.5">Votre prénom *</label>
                  <input type="text" required value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Ahmed" className={inputClass} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111828] mb-1.5">Nom du restaurant *</label>
                  <input type="text" required value={form.restaurant}
                    onChange={e => setForm({ ...form, restaurant: e.target.value })}
                    placeholder="Le Jardin" className={inputClass} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#111828] mb-1.5">Ville *</label>
                <select required value={form.city}
                  onChange={e => setForm({ ...form, city: e.target.value })}
                  className={inputClass}>
                  <option value="">Choisir une ville</option>
                  {cities.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#111828] mb-1.5">Téléphone *</label>
                  <input type="tel" required value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    placeholder="+212 6XX XXX XXX" className={inputClass} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#111828] mb-1.5">Email *</label>
                  <input type="email" required value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="contact@restaurant.ma" className={inputClass} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#111828] mb-1.5">Pack qui vous intéresse</label>
                <select value={form.pack}
                  onChange={e => setForm({ ...form, pack: e.target.value })}
                  className={inputClass}>
                  <option value="">Choisir un pack</option>
                  {packs.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              {state === 'error' && (
                <p className="text-[#C84B31] text-sm bg-[#C84B31]/10 px-4 py-3 rounded-xl">
                  Une erreur s&apos;est produite. Réessayez ou contactez-nous directement.
                </p>
              )}

              <button
                type="submit"
                disabled={state === 'loading'}
                className="btn-cta btn-arrow w-full bg-[#C84B31] text-white py-4 rounded-xl text-sm font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {state === 'loading' ? (
                  <>
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    Demander ma démo gratuite
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </>
                )}
              </button>

              <p className="text-xs text-[#99A1AF] text-center">On vous recontacte dans les 24h. Aucun engagement.</p>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}
