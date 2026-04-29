'use client'
import { useState, useEffect, useRef } from 'react'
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

const STEPS = [
  {
    id: 'identity',
    label: 'Identité',
    hint: 'C\'est parti.',
    title: 'Faisons connaissance.',
    sub: 'Votre nom et celui de votre restaurant.',
    required: ['name', 'restaurant'] as (keyof FormData)[],
  },
  {
    id: 'city',
    label: 'Ville',
    hint: 'On avance bien.',
    title: 'Où servez-vous ?',
    sub: 'Pour qu\'on adapte la démo à votre marché local.',
    required: ['city'] as (keyof FormData)[],
  },
  {
    id: 'contact',
    label: 'Contact',
    hint: 'Plus que quelques infos.',
    title: 'Comment vous joindre ?',
    sub: 'On vous rappelle dans les 24 heures, à votre rythme.',
    required: ['phone', 'email'] as (keyof FormData)[],
  },
  {
    id: 'pack',
    label: 'Pack',
    hint: 'Dernière étape.',
    title: 'Une préférence de pack ?',
    sub: 'Pas obligatoire. On vous aide à choisir pendant la démo.',
    required: [] as (keyof FormData)[],
  },
]

type Pack = {
  id: 'essentiel' | 'business' | 'signature' | 'unsure'
  name: string
  price: string
  desc: string
  badge?: string
}

const PACKS: Pack[] = [
  {
    id: 'essentiel',
    name: 'Essentiel',
    price: '349',
    desc: 'Tout ce qu\'il faut pour digitaliser votre service.',
  },
  {
    id: 'business',
    name: 'Business',
    price: '899',
    desc: 'Transformez votre service en machine à revenus.',
    badge: 'Best seller',
  },
  {
    id: 'signature',
    name: 'Signature',
    price: '1499',
    desc: 'Orchestrez votre établissement, dans les moindres détails.',
  },
  {
    id: 'unsure',
    name: 'Je ne sais pas encore',
    price: '',
    desc: 'On vous aide à choisir pendant la démo.',
  },
]

export default function DemoForm() {
  const [step, setStep] = useState(0)
  const [state, setState] = useState<FormState>('idle')
  const [form, setForm] = useState<FormData>({
    name: '', restaurant: '', city: '', phone: '', email: '', pack: '',
  })

  // ─── Mouse-tracking gradient orb ───
  const orbRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let rafId = 0
    const handleMouseMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        if (orbRef.current) {
          orbRef.current.style.setProperty('--mx', `${e.clientX}px`)
          orbRef.current.style.setProperty('--my', `${e.clientY}px`)
        }
      })
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(rafId)
    }
  }, [])

  const currentStep = STEPS[step]
  const isLastStep = step === STEPS.length - 1
  const totalSteps = STEPS.length

  const isStepValid = () =>
    currentStep.required.every((f) => form[f].trim() !== '')

  function goNext() {
    if (!isStepValid()) return
    if (isLastStep) {
      handleSubmit()
    } else {
      setStep((s) => s + 1)
    }
  }

  function goPrev() {
    if (step > 0) setStep((s) => s - 1)
  }

  async function handleSubmit() {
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

  function handleEnter(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && isStepValid()) {
      e.preventDefault()
      goNext()
    }
  }

  /* ═══════════════════════════════════
     SUCCESS STATE
  ═══════════════════════════════════ */
  if (state === 'success') {
    const firstName = form.name.trim().split(' ')[0] || ''
    return (
      <section className="relative bg-gradient-to-b from-[#F7F8FA] to-white px-5 sm:px-8 py-20 sm:py-28 min-h-[85vh] flex items-center overflow-hidden">
        <div className="absolute top-1/3 right-0 w-96 h-96 rounded-full bg-[#C84B31] opacity-[0.08] blur-3xl pointer-events-none animate-pulse" aria-hidden="true" />
        <div className="absolute bottom-1/4 left-0 w-72 h-72 rounded-full bg-[#111828] opacity-[0.04] blur-3xl pointer-events-none" aria-hidden="true" />

        <div className="relative max-w-2xl mx-auto text-center">
          {/* Animated check rings */}
          <div className="relative w-32 h-32 mx-auto mb-10">
            <div className="absolute inset-0 rounded-full bg-[#C84B31]/10 animate-ping" />
            <div className="absolute inset-3 rounded-full bg-[#C84B31]/15 animate-pulse" />
            <div className="relative w-full h-full bg-gradient-to-br from-[#C84B31] to-[#E26B4D] rounded-full flex items-center justify-center shadow-2xl shadow-[#C84B31]/40">
              <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>

          <h1 className="font-playfair text-4xl sm:text-5xl font-bold text-[#111828] mb-5 leading-tight animate-fade-in-up">
            Bien reçu{firstName && `, ${firstName}`} !
          </h1>
          <p className="text-[#111828]/85 text-lg sm:text-xl leading-relaxed mb-6 max-w-lg mx-auto animate-fade-in-up delay-100">
            Notre équipe vous rappelle dans les 24 heures.
          </p>
          <p className="text-[#6B6B6B] text-base leading-relaxed mb-10 max-w-md mx-auto animate-fade-in-up delay-200">
            Tableat permet à vos clients de payer en <strong className="text-[#111828]">20 secondes chrono</strong>.
            Notre équipe, elle, prendra un peu plus de temps à vous revenir 😁
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-full bg-[#111828] text-white text-sm font-semibold hover:bg-[#1C2C44] transition-colors animate-fade-in-up delay-300"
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
     MAIN MULTI-STEP FORM
  ═══════════════════════════════════ */
  return (
    <section className="relative bg-gradient-to-b from-[#F7F8FA] via-white to-white pt-10 pb-16 sm:pt-16 sm:pb-24 px-5 sm:px-8 overflow-hidden">
      {/* Mouse-tracking radial orb */}
      <div
        ref={orbRef}
        className="absolute inset-0 pointer-events-none hidden lg:block"
        style={{
          background:
            'radial-gradient(circle 500px at var(--mx, 50%) var(--my, 30%), rgba(200,75,49,0.07), transparent 60%)',
          transition: 'background 0.4s ease',
        }}
        aria-hidden="true"
      />
      {/* Static decorative orbs (mobile + desktop) */}
      <div className="absolute top-1/4 right-0 w-72 h-72 rounded-full bg-[#C84B31] opacity-[0.05] blur-3xl pointer-events-none lg:hidden" aria-hidden="true" />
      <div className="absolute bottom-1/4 left-0 w-96 h-96 rounded-full bg-[#111828] opacity-[0.03] blur-3xl pointer-events-none" aria-hidden="true" />

      <div className="relative max-w-2xl mx-auto">

        {/* ─── Header ─── */}
        <div className="text-center mb-8 sm:mb-12">
          <p className="text-[#C84B31] text-xs font-bold uppercase tracking-[0.2em] mb-4 animate-fade-in">
            Démo gratuite · Réponse en 24h
          </p>
          <h1 className="font-playfair text-4xl sm:text-5xl lg:text-6xl font-bold text-[#111828] leading-[1.05] tracking-tight mb-4 animate-fade-in-up">
            Voyez Tableat<br />
            <em className="text-[#C84B31] not-italic">en action.</em>
          </h1>
          <p className="text-[#6B6B6B] text-base sm:text-lg leading-relaxed animate-fade-in-up delay-100 max-w-md mx-auto">
            Quatre étapes, soixante secondes. Vous n&apos;avez rien à préparer.
          </p>
        </div>

        {/* ─── Form card ─── */}
        <div className="bg-white rounded-3xl shadow-[0_24px_60px_-15px_rgba(17,24,40,0.18)] border border-[#F7F8FA] p-6 sm:p-10 animate-fade-in-up delay-200">

          {/* Progress bar */}
          <div className="mb-8 sm:mb-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-[#6B6B6B]">
                Étape <span className="text-[#111828]">{step + 1}</span> sur {totalSteps}
              </span>
              <div className="flex items-center gap-1.5">
                {STEPS.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all duration-500 ease-out ${
                      i < step
                        ? 'w-3 bg-[#C84B31]'
                        : i === step
                        ? 'w-8 bg-gradient-to-r from-[#C84B31] to-[#E26B4D]'
                        : 'w-3 bg-[#E5E7EB]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Step content */}
          <div key={step} className="animate-step-in">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-[#C84B31] mb-3">
              {currentStep.hint}
            </p>
            <h2 className="font-playfair text-2xl sm:text-3xl font-bold text-[#111828] mb-2 leading-tight">
              {currentStep.title}
            </h2>
            <p className="text-[#6B6B6B] text-sm sm:text-base mb-7 sm:mb-8 leading-relaxed">
              {currentStep.sub}
            </p>

            {/* ── Step 1: Identity ── */}
            {step === 0 && (
              <div className="flex flex-col gap-5">
                <Field
                  label="Nom complet"
                  required
                  placeholder="Ahmed El Idrissi"
                  value={form.name}
                  onChange={(v) => setForm({ ...form, name: v })}
                  type="text"
                  autoComplete="name"
                  onKeyDown={handleEnter}
                  autoFocus
                />
                <Field
                  label="Nom du restaurant"
                  required
                  placeholder="Le Jardin"
                  value={form.restaurant}
                  onChange={(v) => setForm({ ...form, restaurant: v })}
                  type="text"
                  autoComplete="organization"
                  onKeyDown={handleEnter}
                />
              </div>
            )}

            {/* ── Step 2: City (free text) ── */}
            {step === 1 && (
              <Field
                label="Votre ville"
                required
                placeholder="Casablanca, Marrakech, Rabat..."
                value={form.city}
                onChange={(v) => setForm({ ...form, city: v })}
                type="text"
                autoComplete="address-level2"
                onKeyDown={handleEnter}
                autoFocus
              />
            )}

            {/* ── Step 3: Contact ── */}
            {step === 2 && (
              <div className="flex flex-col gap-5">
                <Field
                  label="Téléphone"
                  required
                  placeholder="+212 6XX XXX XXX"
                  value={form.phone}
                  onChange={(v) => setForm({ ...form, phone: v })}
                  type="tel"
                  autoComplete="tel"
                  onKeyDown={handleEnter}
                  autoFocus
                />
                <Field
                  label="Email"
                  required
                  placeholder="contact@restaurant.ma"
                  value={form.email}
                  onChange={(v) => setForm({ ...form, email: v })}
                  type="email"
                  autoComplete="email"
                  onKeyDown={handleEnter}
                />
              </div>
            )}

            {/* ── Step 4: Pack visual cards ── */}
            {step === 3 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {PACKS.map((p) => (
                  <PackCard
                    key={p.id}
                    pack={p}
                    isActive={form.pack === p.id}
                    onClick={() => setForm({ ...form, pack: p.id })}
                  />
                ))}
              </div>
            )}

            {/* Error message */}
            {state === 'error' && (
              <p className="mt-6 text-[#C84B31] text-sm bg-[#C84B31]/10 px-5 py-4 rounded-2xl border border-[#C84B31]/20 animate-fade-in-up">
                Une erreur s&apos;est produite. Réessayez ou contactez-nous à{' '}
                <a href="mailto:contact@tableat.ma" className="font-semibold underline">contact@tableat.ma</a>.
              </p>
            )}
          </div>

          {/* ─── Navigation ─── */}
          <div className="flex items-center gap-3 mt-8 sm:mt-10">
            {step > 0 && (
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-full text-sm font-semibold text-[#6B6B6B] hover:text-[#111828] hover:bg-[#F7F8FA] transition-all"
                aria-label="Revenir à l'étape précédente"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
                Retour
              </button>
            )}

            <button
              type="button"
              onClick={goNext}
              disabled={!isStepValid() || state === 'loading'}
              className="ml-auto group inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-full bg-[#C84B31] hover:bg-[#A83A24] disabled:bg-[#E5E7EB] disabled:text-[#9B9B9B] disabled:shadow-none disabled:cursor-not-allowed text-white text-sm font-semibold shadow-lg shadow-[#C84B31]/30 hover:shadow-xl hover:shadow-[#C84B31]/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
            >
              {state === 'loading' ? (
                <>
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Envoi...
                </>
              ) : (
                <>
                  {isLastStep ? 'Demander ma démo' : 'Continuer'}
                  <svg className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-disabled:transform-none" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </>
              )}
            </button>
          </div>

          {/* Trust line */}
          <p className="text-xs text-[#6B6B6B] text-center mt-6 flex items-center justify-center gap-2">
            <svg className="w-3.5 h-3.5 text-[#6B6B6B]/70 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m0-13a4 4 0 014 4v3H8V8a4 4 0 014-4zm-6 7h12a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2v-6a2 2 0 012-2z" />
            </svg>
            Vos données sont protégées · Aucun engagement
          </p>
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════
   FIELD (input avec checkmark inline)
═══════════════════════════════════ */

function Field({
  label, required, placeholder, value, onChange, type, autoComplete, onKeyDown, autoFocus,
}: {
  label: string
  required?: boolean
  placeholder?: string
  value: string
  onChange: (v: string) => void
  type: string
  autoComplete?: string
  onKeyDown?: (e: React.KeyboardEvent) => void
  autoFocus?: boolean
}) {
  const isFilled = value.trim() !== ''
  return (
    <div>
      <label className="block text-sm font-semibold text-[#111828] mb-2">
        {label}
        {required && <span className="text-[#C84B31] ml-0.5" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        <input
          type={type}
          required={required}
          value={value}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className={`w-full px-5 py-4 pr-12 rounded-2xl border-2 text-base text-[#111828] placeholder:text-[#9B9B9B] bg-white focus:outline-none focus:ring-4 focus:ring-[#C84B31]/15 focus:border-[#C84B31] transition-all duration-200 ${
            isFilled ? 'border-[#C84B31]/40' : 'border-[#E5E7EB]'
          }`}
        />
        {/* Inline checkmark when filled */}
        <span
          className={`absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#C84B31] flex items-center justify-center transition-all duration-300 ${
            isFilled ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
          }`}
          aria-hidden="true"
        >
          <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </span>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════
   PACK CARD (étape 4)
═══════════════════════════════════ */

function PackCard({
  pack, isActive, onClick,
}: {
  pack: Pack
  isActive: boolean
  onClick: () => void
}) {
  const isEssentiel = pack.id === 'essentiel'
  const isBusiness = pack.id === 'business'
  const isSignature = pack.id === 'signature'
  const isUnsure = pack.id === 'unsure'

  // Couleurs / styles par pack
  const baseStyle = isEssentiel
    ? 'bg-[#F7F8FA] border-[#E5E7EB] text-[#111828]'
    : isBusiness
    ? 'bg-[#111828] border-[#111828] text-white'
    : isSignature
    ? 'tarif-card-signature text-[#111828]'
    : 'bg-white border-dashed border-[#E5E7EB] text-[#111828]'

  const activeRing = isActive
    ? isBusiness
      ? 'ring-4 ring-[#C84B31]/40 shadow-xl shadow-[#111828]/30'
      : isSignature
      ? 'ring-4 ring-[#9B8048]/30 shadow-xl shadow-[#9B8048]/20'
      : 'ring-4 ring-[#C84B31]/20 shadow-lg shadow-[#C84B31]/15 border-solid'
    : 'hover:shadow-md'

  const accentText = isBusiness
    ? 'text-white/65'
    : isSignature
    ? 'text-[#6B6B6B]'
    : 'text-[#6B6B6B]'

  const titleClass = isSignature ? 'text-[#9B8048]' : ''

  const checkBg = isSignature
    ? 'bg-[#9B8048]'
    : isBusiness
    ? 'bg-[#C84B31]'
    : 'bg-[#C84B31]'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={`relative text-left rounded-2xl p-5 border-2 transition-all duration-200 ${baseStyle} ${activeRing} ${
        isActive ? 'scale-[1.015]' : 'hover:scale-[1.005]'
      } ${isUnsure ? 'sm:col-span-2' : ''}`}
    >
      {/* Badge best-seller */}
      {pack.badge && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#C84B31] text-white text-[10px] font-bold uppercase tracking-[0.18em] shadow-md whitespace-nowrap">
          ★ {pack.badge}
        </span>
      )}

      {/* Active checkmark */}
      <span
        className={`absolute top-3 right-3 w-7 h-7 rounded-full ${checkBg} flex items-center justify-center transition-all duration-300 ${
          isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        }`}
        aria-hidden="true"
      >
        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
        </svg>
      </span>

      <div className="relative">
        <h3 className={`font-playfair font-bold text-xl mb-1 ${titleClass}`}>
          {pack.name}
        </h3>
        {pack.price ? (
          <p className={`text-xs mb-2 ${accentText}`}>
            <span className="font-fraunces text-base font-medium">{pack.price}</span> MAD/mois
          </p>
        ) : (
          <p className={`text-xs mb-2 ${accentText} h-[18px]`}>&nbsp;</p>
        )}
        <p className={`text-xs sm:text-sm leading-snug ${isBusiness ? 'text-white/80' : 'text-[#111828]/85'} ${isSignature ? 'text-[#111828]/85' : ''}`}>
          {pack.desc}
        </p>
      </div>
    </button>
  )
}
