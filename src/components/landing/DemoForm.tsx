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

const PACKS = [
  {
    id: 'essentiel',
    name: 'Essentiel',
    price: '349',
  },
  {
    id: 'business',
    name: 'Business',
    price: '899',
    badge: 'Best',
  },
  {
    id: 'signature',
    name: 'Signature',
    price: '1499',
  },
  {
    id: 'unsure',
    name: 'Je ne sais pas encore',
    price: '',
  },
]

const REQUIRED: (keyof FormData)[] = ['name', 'restaurant', 'city', 'phone', 'email']

export default function DemoForm() {
  const [form, setForm] = useState<FormData>({
    name: '', restaurant: '', city: '', phone: '', email: '', pack: '',
  })
  const [state, setState] = useState<FormState>('idle')

  const completed = REQUIRED.filter((k) => form[k].trim() !== '').length
  const isComplete = completed === REQUIRED.length
  const total = REQUIRED.length

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isComplete || state === 'loading') return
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
    const firstName = form.name.trim().split(' ')[0]
    return (
      <section className="relative bg-gradient-to-b from-[#F7F8FA] to-white px-5 sm:px-8 py-20 sm:py-28 min-h-[80vh] flex items-center overflow-hidden">
        <div className="absolute top-1/3 right-0 w-96 h-96 rounded-full bg-[#C84B31] opacity-[0.08] blur-3xl pointer-events-none animate-pulse" aria-hidden="true" />

        <div className="relative max-w-2xl mx-auto text-center">
          <div className="relative w-28 h-28 mx-auto mb-10">
            <div className="absolute inset-0 rounded-full bg-[#C84B31]/10 animate-ping" />
            <div className="absolute inset-2 rounded-full bg-[#C84B31]/15 animate-pulse" />
            <div className="relative w-full h-full bg-gradient-to-br from-[#C84B31] to-[#E26B4D] rounded-full flex items-center justify-center shadow-2xl shadow-[#C84B31]/40">
              <svg className="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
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
            Tableat permet à vos clients de payer en{' '}
            <strong className="text-[#111828]">20 secondes chrono</strong>.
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
     IDLE / LOADING / ERROR
  ═══════════════════════════════════ */
  return (
    <section className="relative bg-gradient-to-b from-[#F7F8FA] via-white to-white pt-8 sm:pt-14 pb-16 sm:pb-24 px-4 sm:px-8 overflow-hidden">
      {/* Decorative orbs */}
      <div className="absolute top-1/3 right-0 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-[#C84B31] opacity-[0.06] blur-3xl pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-1/4 left-0 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-[#111828] opacity-[0.04] blur-3xl pointer-events-none" aria-hidden="true" />

      <div className="relative max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">

          {/* ─── LEFT: Hero ─── */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 order-1">
            <div className="animate-fade-in-up">
              <p className="text-[#C84B31] text-[11px] font-bold uppercase tracking-[0.22em] mb-3 sm:mb-4">
                Démo gratuite · Réponse 24h
              </p>
              <h1 className="font-playfair text-[36px] leading-[1.05] sm:text-5xl lg:text-6xl font-bold text-[#111828] tracking-tight mb-3 sm:mb-5">
                Voyez Tableat<br />
                <em className="text-[#C84B31] not-italic">en action.</em>
              </h1>
              <p className="text-[#6B6B6B] text-base sm:text-lg leading-relaxed mb-6 sm:mb-8 max-w-md">
                30 minutes adaptées à votre restaurant. Sans engagement, sans pression.
              </p>
            </div>

            {/* Trust points - desktop only (mobile: too much vertical space) */}
            <ul className="hidden lg:flex flex-col gap-3.5 mb-10 animate-fade-in-up delay-100">
              {[
                'Démo personnalisée pour votre restaurant',
                'Mise en ligne en moins de 24 heures',
                'Sans engagement, sans pression',
              ].map((t, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#C84B31]/10 flex items-center justify-center flex-shrink-0">
                    <svg className="w-3.5 h-3.5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.75} d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                  <span className="text-[#111828] text-base font-medium leading-snug">{t}</span>
                </li>
              ))}
            </ul>

            {/* Témoignage - desktop only */}
            <div className="hidden lg:block bg-[#111828] rounded-3xl p-7 relative overflow-hidden shadow-xl shadow-[#111828]/20 animate-fade-in-up delay-200">
              <div className="absolute top-2 right-5 text-[100px] leading-none text-[#C84B31]/25 font-playfair font-bold select-none pointer-events-none" aria-hidden="true">&ldquo;</div>
              <p className="text-white/90 text-base leading-relaxed font-playfair mb-6 relative z-10">
                L&apos;installation s&apos;est faite en moins de 24 heures. Aucune formation nécessaire pour l&apos;équipe.
              </p>
              <div className="flex items-center gap-3 relative z-10">
                <div className="w-10 h-10 rounded-2xl bg-[#C84B31] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  YM
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">Youssef M.</p>
                  <p className="text-white/55 text-xs">Café Chams Al Lil · Rabat</p>
                </div>
              </div>
            </div>
          </div>

          {/* ─── RIGHT: Form card ─── */}
          <div className="lg:col-span-7 order-2 animate-fade-in-up delay-100">
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-3xl shadow-[0_24px_60px_-15px_rgba(17,24,40,0.18)] border border-[#F0F0F0] p-5 sm:p-10"
            >
              {/* Decorative top header */}
              <div className="flex items-center gap-3 mb-7 sm:mb-9">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#C84B31]/30" />
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.3em] text-[#C84B31] whitespace-nowrap">
                  ✦ Demande de démo
                </span>
                <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#C84B31]/30" />
              </div>

              {/* ── Section: Vous ── */}
              <SectionLabel>À propos de vous</SectionLabel>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 mb-7 sm:mb-8">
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
              </div>

              {/* ── Section: Ville ── */}
              <SectionLabel>Localisation</SectionLabel>
              <div className="mb-7 sm:mb-8">
                <Field
                  label="Ville"
                  required
                  placeholder="Casablanca, Marrakech, Rabat..."
                  value={form.city}
                  onChange={(v) => setForm({ ...form, city: v })}
                  type="text"
                  autoComplete="address-level2"
                />
              </div>

              {/* ── Section: Contact ── */}
              <SectionLabel>Contact</SectionLabel>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 mb-7 sm:mb-8">
                <Field
                  label="Téléphone"
                  required
                  placeholder="+212 6XX XXX XXX"
                  value={form.phone}
                  onChange={(v) => setForm({ ...form, phone: v })}
                  type="tel"
                  autoComplete="tel"
                  icon={
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  }
                />
                <Field
                  label="Email"
                  required
                  placeholder="contact@restaurant.ma"
                  value={form.email}
                  onChange={(v) => setForm({ ...form, email: v })}
                  type="email"
                  autoComplete="email"
                  icon={
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  }
                />
              </div>

              {/* ── Section: Pack ── */}
              <SectionLabel optional>Pack qui vous intéresse</SectionLabel>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mb-8">
                {PACKS.map((p) => (
                  <PackOption
                    key={p.id}
                    pack={p}
                    isActive={form.pack === p.id}
                    onClick={() => setForm({ ...form, pack: p.id })}
                  />
                ))}
              </div>

              {/* ── Submit area ── */}
              <div className="border-t border-[#F0F0F0] pt-6">
                {/* Progress */}
                <div className="flex items-center justify-between mb-5 text-xs">
                  <span className="text-[#6B6B6B] font-medium">
                    {completed === total ? (
                      <span className="text-[#C84B31] font-semibold inline-flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.75} d="M5 13l4 4L19 7" />
                        </svg>
                        Tout est rempli
                      </span>
                    ) : (
                      `${completed} / ${total} champs complétés`
                    )}
                  </span>
                  <div className="flex gap-1.5">
                    {Array.from({ length: total }).map((_, i) => (
                      <span
                        key={i}
                        className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                          i < completed ? 'bg-[#C84B31]' : 'bg-[#E5E7EB]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Error message */}
                {state === 'error' && (
                  <p className="mb-4 text-[#C84B31] text-sm bg-[#C84B31]/10 px-4 py-3 rounded-2xl border border-[#C84B31]/20">
                    Une erreur s&apos;est produite. Réessayez ou écrivez-nous à{' '}
                    <a href="mailto:contact@tableat.ma" className="font-semibold underline">
                      contact@tableat.ma
                    </a>.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!isComplete || state === 'loading'}
                  className={`group w-full inline-flex items-center justify-center gap-2.5 py-4 sm:py-5 rounded-full text-white text-base font-semibold transition-all duration-300 ${
                    isComplete && state !== 'loading'
                      ? 'bg-[#C84B31] hover:bg-[#A83A24] shadow-lg shadow-[#C84B31]/30 hover:shadow-xl hover:shadow-[#C84B31]/40 hover:-translate-y-0.5 animate-cta-glow'
                      : 'bg-[#E5E7EB] text-[#9B9B9B] cursor-not-allowed shadow-none'
                  }`}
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
                      <svg className="w-5 h-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </>
                  )}
                </button>

                <p className="text-xs text-[#6B6B6B] text-center mt-5 flex items-center justify-center gap-2">
                  <svg className="w-3.5 h-3.5 text-[#6B6B6B]/70 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m0-13a4 4 0 014 4v3H8V8a4 4 0 014-4zm-6 7h12a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2v-6a2 2 0 012-2z" />
                  </svg>
                  Vos données sont protégées · Aucun engagement
                </p>
              </div>
            </form>

            {/* Témoignage - mobile only */}
            <div className="lg:hidden mt-8 bg-[#111828] rounded-3xl p-7 relative overflow-hidden shadow-xl shadow-[#111828]/20">
              <div className="absolute top-2 right-4 text-[80px] leading-none text-[#C84B31]/25 font-playfair font-bold select-none pointer-events-none" aria-hidden="true">&ldquo;</div>
              <p className="text-white/90 text-sm leading-relaxed font-playfair mb-5 relative z-10">
                L&apos;installation s&apos;est faite en moins de 24 heures. Aucune formation nécessaire pour l&apos;équipe.
              </p>
              <div className="flex items-center gap-3 relative z-10">
                <div className="w-10 h-10 rounded-2xl bg-[#C84B31] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  YM
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">Youssef M.</p>
                  <p className="text-white/55 text-xs">Café Chams Al Lil · Rabat</p>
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
   SECTION LABEL — bandeau éditorial
═══════════════════════════════════ */
function SectionLabel({ children, optional }: { children: React.ReactNode; optional?: boolean }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-[#C84B31]">
        {children}
      </span>
      {optional && (
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#9B9B9B] -ml-1">
          (optionnel)
        </span>
      )}
      <span className="h-px flex-1 bg-[#F0F0F0]" />
    </div>
  )
}

/* ═══════════════════════════════════
   FIELD — input avec icône + checkmark inline
═══════════════════════════════════ */
function Field({
  label, required, placeholder, value, onChange, type, autoComplete, icon,
}: {
  label: string
  required?: boolean
  placeholder?: string
  value: string
  onChange: (v: string) => void
  type: string
  autoComplete?: string
  icon?: React.ReactNode
}) {
  const isFilled = value.trim() !== ''
  return (
    <div>
      <label className="block text-sm font-semibold text-[#111828] mb-2">
        {label}
        {required && <span className="text-[#C84B31] ml-0.5" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        {icon && (
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9B9B9B] pointer-events-none">
            {icon}
          </span>
        )}
        <input
          type={type}
          required={required}
          value={value}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full ${icon ? 'pl-12' : 'pl-5'} pr-12 py-4 rounded-2xl border-2 text-base text-[#111828] placeholder:text-[#9B9B9B] bg-white focus:outline-none focus:ring-4 focus:ring-[#C84B31]/15 focus:border-[#C84B31] transition-all duration-200 ${
            isFilled ? 'border-[#C84B31]/40' : 'border-[#E5E7EB]'
          }`}
        />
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
   PACK OPTION — card visuelle 2x2 grid
═══════════════════════════════════ */
function PackOption({
  pack, isActive, onClick,
}: {
  pack: { id: string; name: string; price: string; badge?: string }
  isActive: boolean
  onClick: () => void
}) {
  const isEssentiel = pack.id === 'essentiel'
  const isBusiness = pack.id === 'business'
  const isSignature = pack.id === 'signature'
  const isUnsure = pack.id === 'unsure'

  const bg = isEssentiel
    ? 'bg-[#F7F8FA]'
    : isBusiness
    ? 'bg-[#111828] text-white'
    : isSignature
    ? 'tarif-card-signature'
    : 'bg-white'

  const border = isUnsure
    ? (isActive ? 'border-solid border-[#C84B31]' : 'border-dashed border-[#D1D5DB]')
    : isActive
    ? isSignature
      ? 'border-[#9B8048]'
      : 'border-[#C84B31]'
    : 'border-[#E5E7EB]'

  const ring = isActive
    ? isSignature
      ? 'ring-4 ring-[#9B8048]/20'
      : 'ring-4 ring-[#C84B31]/20'
    : ''

  const titleColor = isSignature
    ? 'text-[#9B8048]'
    : isBusiness
    ? 'text-white'
    : 'text-[#111828]'

  const priceColor = isBusiness ? 'text-white/65' : 'text-[#6B6B6B]'

  const checkColor = isSignature ? 'bg-[#9B8048]' : 'bg-[#C84B31]'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={`relative text-left rounded-2xl p-4 sm:p-5 border-2 transition-all duration-200 ${bg} ${border} ${ring} ${
        isActive ? 'shadow-md' : 'hover:border-[#C84B31]/50 hover:shadow-sm'
      }`}
    >
      {pack.badge && (
        <span className="absolute -top-2 right-3 px-2 py-0.5 rounded-full bg-[#C84B31] text-white text-[9px] font-bold uppercase tracking-[0.15em] shadow-md">
          ★ {pack.badge}
        </span>
      )}

      <span
        className={`absolute top-3 right-3 w-5 h-5 rounded-full ${checkColor} flex items-center justify-center transition-all duration-300 ${
          isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        }`}
        aria-hidden="true"
      >
        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
        </svg>
      </span>

      <div className="relative pr-6">
        <p className={`font-playfair font-bold ${isUnsure ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'} mb-0.5 leading-tight ${titleColor}`}>
          {pack.name}
        </p>
        {pack.price ? (
          <p className={`text-[11px] sm:text-xs ${priceColor}`}>
            <span className="font-fraunces text-[15px] sm:text-base font-medium">{pack.price}</span> MAD/mois
          </p>
        ) : (
          <p className={`text-[11px] sm:text-xs ${priceColor}`}>
            On vous aide à choisir
          </p>
        )}
      </div>
    </button>
  )
}
