'use client'
import { useState } from 'react'
import Link from 'next/link'

type FormState = 'idle' | 'loading' | 'success' | 'error'

const CITIES = ['Casablanca', 'Marrakech', 'Agadir', 'Rabat', 'Tanger', 'Fès', 'Autre']
const PACKS = ['Essentiel · 349 MAD/mois', 'Business · 899 MAD/mois', 'Signature · 1499 MAD/mois', 'Je ne sais pas encore']

const TRUST_POINTS = [
  'Démo personnalisée pour votre restaurant',
  'Mise en ligne en moins de 24 heures',
  'Sans engagement, sans pression',
]

export default function DemoForm() {
  const [state, setState] = useState<FormState>('idle')
  const [form, setForm] = useState({
    name: '', restaurant: '', city: '', phone: '', email: '', pack: '',
  })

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

  /* ═══════════════════════════════════
     SUCCESS STATE
  ═══════════════════════════════════ */
  if (state === 'success') {
    return (
      <section
        id="demo"
        className="relative bg-gradient-to-b from-[#F7F8FA] to-white px-5 sm:px-8 py-24 sm:py-32 min-h-[80vh] flex items-center overflow-hidden"
      >
        <div className="absolute top-1/3 right-0 w-72 h-72 rounded-full bg-[#C84B31] opacity-[0.05] blur-3xl pointer-events-none" aria-hidden="true" />

        <div className="relative max-w-2xl mx-auto text-center animate-fade-in-up">
          <div className="w-24 h-24 bg-[#C84B31]/10 rounded-full flex items-center justify-center mx-auto mb-8 ring-8 ring-[#C84B31]/5">
            <svg className="w-12 h-12 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="font-playfair text-4xl sm:text-5xl font-bold text-[#111828] mb-5 leading-tight">
            Bien reçu !
          </h1>
          <p className="text-[#111828]/85 text-lg sm:text-xl leading-relaxed max-w-lg mx-auto mb-6">
            Notre équipe vous rappelle dans les 24 heures.
          </p>
          <p className="text-[#6B6B6B] text-base leading-relaxed max-w-md mx-auto mb-10">
            Tableat permet à vos clients de payer en <strong className="text-[#111828]">20 secondes chrono</strong>.
            Notre équipe, elle, prendra un peu plus de temps à vous revenir 😁
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-full bg-[#111828] text-white text-sm font-semibold hover:bg-[#1C2C44] transition-colors"
          >
            Retour à l&apos;accueil
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </section>
    )
  }

  /* ═══════════════════════════════════
     IDLE / LOADING / ERROR STATE
  ═══════════════════════════════════ */
  return (
    <section
      id="demo"
      className="relative bg-gradient-to-b from-[#F7F8FA] via-white to-white pt-10 pb-20 sm:pt-16 sm:pb-28 px-5 sm:px-8 overflow-hidden"
    >
      {/* Decorative orbs */}
      <div className="absolute top-1/4 right-0 w-72 h-72 rounded-full bg-[#C84B31] opacity-[0.05] blur-3xl pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-1/4 left-0 w-96 h-96 rounded-full bg-[#111828] opacity-[0.03] blur-3xl pointer-events-none" aria-hidden="true" />

      <div className="relative max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">

          {/* ─── LEFT : Hero copy + témoignage (sticky desktop) ─── */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="animate-fade-in-up">
              <p className="text-[#C84B31] text-xs font-bold uppercase tracking-[0.2em] mb-5">
                Démo gratuite
              </p>
              <h1 className="font-playfair text-4xl sm:text-5xl lg:text-[56px] font-bold text-[#111828] leading-[1.05] tracking-tight mb-6">
                Voyez Tableat<br />
                <em className="text-[#C84B31] not-italic">en action.</em>
              </h1>
              <p className="text-[#6B6B6B] text-base sm:text-lg leading-relaxed mb-8 max-w-md">
                30 minutes adaptées à votre restaurant.
                On vous montre, vous décidez.
              </p>
            </div>

            {/* Trust indicators */}
            <ul className="animate-fade-in-up delay-100 flex flex-col gap-3.5 mb-10">
              {TRUST_POINTS.map((t, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#C84B31]/10 flex items-center justify-center flex-shrink-0">
                    <svg className="w-3.5 h-3.5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.75} d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                  <span className="text-[#111828] text-sm sm:text-base font-medium leading-snug">{t}</span>
                </li>
              ))}
            </ul>

            {/* Témoignage — desktop only (mobile en bas du form) */}
            <div className="animate-fade-in-up delay-200 hidden lg:block bg-[#111828] rounded-3xl p-8 relative overflow-hidden shadow-xl shadow-[#111828]/20">
              <div
                className="absolute top-2 right-5 text-[100px] leading-none text-[#C84B31]/25 font-playfair font-bold select-none pointer-events-none"
                aria-hidden="true"
              >
                &ldquo;
              </div>
              <p className="text-white/90 text-base leading-relaxed font-playfair mb-7 relative z-10">
                L&apos;installation s&apos;est faite en moins de 24 heures.
                Aucune formation nécessaire pour l&apos;équipe. Ils ont tout compris en 5 minutes.
              </p>
              <div className="flex items-center gap-3 relative z-10">
                <div className="w-11 h-11 rounded-2xl bg-[#C84B31] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  YM
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">Youssef M.</p>
                  <p className="text-white/55 text-xs">Directeur · Café Chams Al Lil · Rabat</p>
                </div>
              </div>
            </div>
          </div>

          {/* ─── RIGHT : Form ─── */}
          <div className="lg:col-span-7 animate-fade-in-up delay-100">
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-3xl p-6 sm:p-10 shadow-[0_24px_60px_-15px_rgba(17,24,40,0.18)] border border-[#F7F8FA]"
            >
              <div className="mb-7 sm:mb-8">
                <h2 className="font-playfair text-2xl sm:text-3xl font-bold text-[#111828] mb-2 leading-tight">
                  Réservez votre démo
                </h2>
                <p className="text-[#6B6B6B] text-sm sm:text-base">
                  Réponse sous 24 heures · Sans engagement
                </p>
              </div>

              <div className="flex flex-col gap-5 sm:gap-6">

                {/* Prénom + Restaurant */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                  <Field
                    label="Votre prénom"
                    required
                    placeholder="Ahmed"
                    value={form.name}
                    onChange={(v) => setForm({ ...form, name: v })}
                    type="text"
                    autoComplete="given-name"
                  />
                  <Field
                    label="Nom du restaurant"
                    required
                    placeholder="Le Jardin"
                    value={form.restaurant}
                    onChange={(v) => setForm({ ...form, restaurant: v })}
                    type="text"
                    autoComplete="organization"
                  />
                </div>

                {/* Ville */}
                <SelectField
                  label="Ville"
                  required
                  placeholder="Choisir une ville"
                  value={form.city}
                  onChange={(v) => setForm({ ...form, city: v })}
                  options={CITIES}
                />

                {/* Téléphone + Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                  <Field
                    label="Téléphone"
                    required
                    placeholder="+212 6XX XXX XXX"
                    value={form.phone}
                    onChange={(v) => setForm({ ...form, phone: v })}
                    type="tel"
                    autoComplete="tel"
                  />
                  <Field
                    label="Email"
                    required
                    placeholder="contact@restaurant.ma"
                    value={form.email}
                    onChange={(v) => setForm({ ...form, email: v })}
                    type="email"
                    autoComplete="email"
                  />
                </div>

                {/* Pack */}
                <SelectField
                  label="Pack qui vous intéresse"
                  placeholder="Choisir un pack"
                  value={form.pack}
                  onChange={(v) => setForm({ ...form, pack: v })}
                  options={PACKS}
                />

                {/* Error */}
                {state === 'error' && (
                  <p className="text-[#C84B31] text-sm bg-[#C84B31]/10 px-5 py-4 rounded-2xl border border-[#C84B31]/20">
                    Une erreur s&apos;est produite. Réessayez ou contactez-nous directement à contact@tableat.ma.
                  </p>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={state === 'loading'}
                  className="w-full bg-[#C84B31] hover:bg-[#A83A24] disabled:opacity-60 disabled:cursor-not-allowed text-white py-5 rounded-2xl text-base font-semibold inline-flex items-center justify-center gap-2.5 shadow-lg shadow-[#C84B31]/30 hover:shadow-xl hover:shadow-[#C84B31]/40 hover:-translate-y-0.5 transition-all duration-300 mt-2"
                >
                  {state === 'loading' ? (
                    <>
                      <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Envoi en cours...
                    </>
                  ) : (
                    <>
                      Demander ma démo gratuite
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </>
                  )}
                </button>

                {/* Trust line */}
                <p className="text-xs text-[#6B6B6B] text-center flex items-center justify-center gap-2 mt-1">
                  <svg className="w-3.5 h-3.5 text-[#6B6B6B]/70 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m0-13a4 4 0 014 4v3H8V8a4 4 0 014-4zm-6 7h12a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2v-6a2 2 0 012-2z" />
                  </svg>
                  Vos données sont protégées. Aucun engagement.
                </p>
              </div>
            </form>

            {/* Témoignage — mobile only */}
            <div className="lg:hidden mt-8 bg-[#111828] rounded-3xl p-7 relative overflow-hidden shadow-xl shadow-[#111828]/20">
              <div
                className="absolute top-2 right-4 text-[80px] leading-none text-[#C84B31]/25 font-playfair font-bold select-none pointer-events-none"
                aria-hidden="true"
              >
                &ldquo;
              </div>
              <p className="text-white/90 text-sm leading-relaxed font-playfair mb-5 relative z-10">
                L&apos;installation s&apos;est faite en moins de 24 heures.
                Aucune formation nécessaire pour l&apos;équipe. Ils ont tout compris en 5 minutes.
              </p>
              <div className="flex items-center gap-3 relative z-10">
                <div className="w-11 h-11 rounded-2xl bg-[#C84B31] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  YM
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">Youssef M.</p>
                  <p className="text-white/55 text-xs">Directeur · Café Chams Al Lil · Rabat</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════
   FIELD COMPONENTS
═══════════════════════════════════ */

const inputClasses = "w-full px-5 py-4 rounded-2xl border border-[#E5E7EB] text-base text-[#111828] placeholder:text-[#9B9B9B] bg-white focus:outline-none focus:ring-4 focus:ring-[#C84B31]/15 focus:border-[#C84B31] transition-all duration-200"

function Field({
  label, required, placeholder, value, onChange, type, autoComplete,
}: {
  label: string
  required?: boolean
  placeholder?: string
  value: string
  onChange: (v: string) => void
  type: string
  autoComplete?: string
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-[#111828] mb-2">
        {label}
        {required && <span className="text-[#C84B31] ml-0.5" aria-hidden="true">*</span>}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputClasses}
      />
    </div>
  )
}

function SelectField({
  label, required, placeholder, value, onChange, options,
}: {
  label: string
  required?: boolean
  placeholder: string
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-[#111828] mb-2">
        {label}
        {required && <span className="text-[#C84B31] ml-0.5" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        <select
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClasses} appearance-none pr-12 cursor-pointer`}
        >
          <option value="">{placeholder}</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
        <svg
          className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9B9B9B] pointer-events-none"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  )
}
