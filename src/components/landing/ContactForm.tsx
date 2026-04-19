'use client'
import { useState } from 'react'
import { useScrollReveal } from '@/hooks/useScrollReveal'

type FormState = 'idle' | 'loading' | 'success' | 'error'

export default function ContactForm() {
  useScrollReveal()
  const [state, setState] = useState<FormState>('idle')
  const [form, setForm] = useState({
    name: '', email: '', phone: '', restaurant: '', subject: '', message: '',
  })

  const inputClass = "w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 focus:border-[#C84B31]/40 bg-white transition-all duration-200"

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setState('loading')
    try {
      const res = await fetch('/api/contact', {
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
      <section id="contact" className="py-24 px-6 bg-white">
        <div className="max-w-2xl mx-auto text-center animate-fade-in-up">
          <div className="w-20 h-20 bg-[#C84B31]/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="font-playfair text-3xl font-bold text-[#111828] mb-4">
            Bien reçu !
          </h2>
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
    <section id="contact" className="py-24 px-6 bg-white">
      <div className="max-w-3xl mx-auto">
        <div className="reveal text-center mb-12">
          <p className="text-sm font-semibold text-[#C84B31] uppercase tracking-wider mb-3">Contact</p>
          <h2 className="font-playfair text-4xl sm:text-5xl font-bold text-[#111828] leading-tight mb-4">
            Parlons de votre restaurant.
          </h2>
          <p className="text-[#99A1AF] leading-relaxed text-base sm:text-lg">
            Une question, une remarque, un projet&nbsp;? Écrivez-nous, on vous répond rapidement.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="reveal delay-100 bg-[#F7F8FA] rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#111828] mb-1.5">
                Votre prénom *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ahmed"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#111828] mb-1.5">
                Email *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="contact@restaurant.ma"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#111828] mb-1.5">
                Téléphone
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+212 6XX XXX XXX"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#111828] mb-1.5">
                Nom du restaurant
              </label>
              <input
                type="text"
                value={form.restaurant}
                onChange={(e) => setForm({ ...form, restaurant: e.target.value })}
                placeholder="Le Jardin"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#111828] mb-1.5">
              Sujet *
            </label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Question sur les tarifs, demande d'information…"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#111828] mb-1.5">
              Votre message *
            </label>
            <textarea
              required
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Bonjour, j'aimerais en savoir plus sur Tableat…"
              className={`${inputClass} resize-none`}
            />
          </div>

          {state === 'error' && (
            <p className="text-[#C84B31] text-sm bg-[#C84B31]/10 px-4 py-3 rounded-xl">
              Une erreur s&apos;est produite. Réessayez ou écrivez-nous directement à contact@tableat.ma
            </p>
          )}

          <button
            type="submit"
            disabled={state === 'loading'}
            className="btn-cta btn-arrow w-full bg-[#C84B31] text-white py-4 rounded-xl text-sm font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-2 hover:bg-[#A83A24] transition-colors"
          >
            {state === 'loading' ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Envoi en cours…
              </>
            ) : (
              <>
                Envoyer le message
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </>
            )}
          </button>

          <p className="text-xs text-[#99A1AF] text-center">
            On vous recontacte dans les 24h. Vos données ne sont jamais partagées.
          </p>
        </form>
      </div>
    </section>
  )
}
