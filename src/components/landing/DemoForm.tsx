'use client'
import { useState } from 'react'
import Link from 'next/link'

type FormState = 'idle' | 'loading' | 'success' | 'error'
type FormData = {
  name: string
  restaurant: string
  city: string
  phone: string
  email: string
  pack: string
}

type PackId = 'essentiel' | 'business' | 'signature' | 'unsure'
const PACKS: { id: PackId; label: string; star?: boolean }[] = [
  { id: 'essentiel', label: 'Essentiel' },
  { id: 'business', label: 'Business', star: true },
  { id: 'signature', label: 'Signature' },
  { id: 'unsure', label: 'Je ne sais pas' },
]

export default function DemoForm() {
  const [form, setForm] = useState<FormData>({
    name: '', restaurant: '', city: '', phone: '', email: '', pack: '',
  })
  const [state, setState] = useState<FormState>('idle')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (state === 'loading') return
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
     SUCCESS STATE — sobre, minimaliste
  ═══════════════════════════════════ */
  if (state === 'success') {
    const firstName = form.name.trim().split(' ')[0]
    return (
      <section className="bg-white px-5 sm:px-8 py-20 sm:py-28 min-h-[80vh] flex items-center">
        <div className="max-w-md mx-auto text-center w-full animate-fade-in-up">
          <div className="w-16 h-16 mx-auto mb-8 rounded-full bg-[#C84B31] flex items-center justify-center">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.75} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="font-playfair text-[32px] sm:text-[40px] font-bold text-[#111828] tracking-tight leading-[1.1] mb-5">
            Bien reçu{firstName && `, ${firstName}`}
          </h1>
          <p className="text-[#111828]/85 text-base sm:text-lg leading-relaxed mb-4 max-w-sm mx-auto">
            Notre équipe vous contacte dans les 24 heures.
          </p>
          <p className="text-[#6B6B6B] text-sm sm:text-base leading-relaxed mb-10 max-w-md mx-auto">
            Tableat permet à vos clients de payer en{' '}
            <strong className="text-[#111828]">20 secondes chrono</strong>.
            Notre équipe, elle, prendra un peu plus de temps à vous revenir 😁
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#111828] hover:bg-[#1C2C44] text-white text-sm font-medium transition-colors"
          >
            Retour à l&apos;accueil
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </section>
    )
  }

  /* ═══════════════════════════════════
     IDLE / LOADING / ERROR
  ═══════════════════════════════════ */
  return (
    <section className="bg-white px-5 sm:px-8 pt-10 pb-16 sm:pt-20 sm:pb-28">
      <div className="max-w-md mx-auto">

        {/* ── Hero compact ── */}
        <div className="text-center mb-10 sm:mb-14 animate-fade-in-up">
          <p className="text-[#C84B31] text-[11px] font-bold uppercase tracking-[0.22em] mb-4">
            Démo gratuite
          </p>
          <h1 className="font-playfair text-[34px] sm:text-[44px] font-bold text-[#111828] tracking-tight leading-[1.08] mb-4 [text-wrap:balance]">
            Voyez Tableat <em className="text-[#C84B31] not-italic">en action.</em>
          </h1>
          <p className="text-[#6B6B6B] text-base sm:text-[17px] leading-relaxed">
            30 minutes, sans engagement.
          </p>
        </div>

        {/* ── Form ── */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 animate-fade-in-up delay-100"
        >
          <Field
            label="Nom complet"
            required
            placeholder="Ahmed El Idrissi"
            value={form.name}
            onChange={(v) => setForm({ ...form, name: v })}
            type="text"
            autoComplete="name"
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

          <Field
            label="Ville"
            required
            placeholder="Casablanca"
            value={form.city}
            onChange={(v) => setForm({ ...form, city: v })}
            type="text"
            autoComplete="address-level2"
          />

          <Field
            label="Téléphone"
            required
            placeholder="+212 6XX XXX XXX"
            value={form.phone}
            onChange={(v) => setForm({ ...form, phone: v })}
            type="tel"
            autoComplete="tel"
            inputMode="tel"
          />

          <Field
            label="Email"
            required
            placeholder="contact@restaurant.ma"
            value={form.email}
            onChange={(v) => setForm({ ...form, email: v })}
            type="email"
            autoComplete="email"
            inputMode="email"
          />

          {/* Pack — chips minimalistes */}
          <fieldset className="border-0 p-0 m-0">
            <legend className="block text-[15px] font-medium text-[#111828] mb-3">
              Pack qui vous intéresse
              <span className="text-[#6B6B6B] font-normal ml-2">— optionnel</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {PACKS.map((p) => (
                <Chip
                  key={p.id}
                  id={p.id}
                  label={p.label}
                  star={p.star}
                  isActive={form.pack === p.id}
                  onClick={() => setForm({ ...form, pack: p.id })}
                />
              ))}
            </div>
          </fieldset>

          {/* Error message */}
          {state === 'error' && (
            <p
              role="alert"
              className="text-sm text-[#C84B31] text-center -mb-1"
            >
              Erreur lors de l&apos;envoi. Réessayez ou écrivez à{' '}
              <a href="mailto:contact@tableat.ma" className="font-semibold underline">
                contact@tableat.ma
              </a>.
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={state === 'loading'}
            className="group mt-3 w-full inline-flex items-center justify-center gap-2 py-4 rounded-full bg-[#C84B31] hover:bg-[#A83A24] disabled:bg-[#E5E7EB] disabled:text-[#9B9B9B] disabled:cursor-not-allowed text-white text-[15px] font-semibold transition-all duration-200 active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#C84B31]/30"
            aria-busy={state === 'loading'}
          >
            <span>Demander ma démo</span>
            {state === 'loading' ? (
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            )}
          </button>

          <p className="text-xs text-[#6B6B6B] text-center mt-1">
            Réponse sous 24 heures · Aucun engagement
          </p>
        </form>

      </div>
    </section>
  )
}

/* ═══════════════════════════════════
   FIELD — input ultra clean
═══════════════════════════════════ */
function Field({
  label, required, placeholder, value, onChange, type, autoComplete, inputMode,
}: {
  label: string
  required?: boolean
  placeholder?: string
  value: string
  onChange: (v: string) => void
  type: string
  autoComplete?: string
  inputMode?: 'tel' | 'email' | 'text' | 'numeric'
}) {
  return (
    <div className="group">
      <label className="block text-[15px] font-medium text-[#111828] mb-2 transition-colors duration-200 group-focus-within:text-[#C84B31]">
        {label}
        {required && <span className="text-[#C84B31] font-normal ml-0.5" aria-hidden="true">*</span>}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        autoComplete={autoComplete}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3.5 rounded-xl bg-[#F7F8FA] text-base text-[#111828] placeholder:text-[#6B6B6B] caret-[#C84B31] focus:outline-none focus:bg-white transition-colors duration-200"
      />
    </div>
  )
}

/* ═══════════════════════════════════
   CHIP — pack selector avec couleurs identitaires
═══════════════════════════════════ */
function Chip({
  id, label, isActive, onClick, star,
}: {
  id: PackId
  label: string
  isActive: boolean
  onClick: () => void
  star?: boolean
}) {
  // Couleurs par pack — alignées avec /tarifs et compare mobile
  const isSignature = id === 'signature'

  // Style actif spécifique au pack
  const activeStyle = isSignature
    ? 'bg-gradient-to-br from-[#9B8048] to-[#B89460] text-white shadow-md shadow-[#9B8048]/25'
    : 'bg-[#111828] text-white'

  // Style par défaut (avec un accent gold pour Signature)
  const idleStyle = isSignature
    ? 'bg-[#F7F8FA] text-[#9B8048] hover:bg-[#EDEEF0]'
    : 'bg-[#F7F8FA] text-[#111828] hover:bg-[#EDEEF0]'

  // Couleur de l'étoile selon état + pack
  const starColor = isActive
    ? 'text-[#E26B4D]'
    : 'text-[#C84B31]'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-sm font-medium transition-all duration-200 focus:outline-none focus-visible:shadow-[0_0_0_3px_rgba(17,24,40,0.15)] ${
        isActive ? activeStyle : idleStyle
      }`}
    >
      {star && (
        <span className={`text-[11px] ${starColor}`} aria-hidden="true">
          ★
        </span>
      )}
      {label}
    </button>
  )
}
