'use client'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'

export default function IdentifyForm({
  lang,
  restaurantName,
  onSubmit,
  defaultName,
  defaultEmail,
}: {
  lang: Lang
  restaurantName: string
  onSubmit: (name: string, email: string) => Promise<void>
  defaultName?: string
  defaultEmail?: string
}) {
  const tr = translations[lang]
  const [name, setName] = useState(defaultName ?? '')
  const [email, setEmail] = useState(defaultEmail ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isValid = name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isValid) return
    setLoading(true)
    setError('')
    try {
      await onSubmit(name.trim(), email.trim().toLowerCase())
    } catch {
      setError('Une erreur est survenue. Réessayez.')
      setLoading(false)
    }
  }

  const inputClass = cn(
    'w-full px-4 py-4 rounded-2xl text-base text-[#111828] placeholder-[#99A1AF]/60',
    'border border-[#99A1AF]/20 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 focus:border-[#C84B31]/40',
    'bg-white transition-all duration-200',
    lang === 'ar' && 'text-right'
  )

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F7F8FA]">
      {/* Header */}
      <div className="bg-[#111828] px-6 pt-14 pb-10">
        <p className="text-[#C84B31] text-sm font-semibold mb-2">{restaurantName}</p>
        <h1 className="text-white text-3xl font-bold leading-tight">
          {tr.welcome} 👋
        </h1>
        <p className="text-[#99A1AF] text-sm mt-2">
          {lang === 'fr' && 'Entrez vos infos pour commencer à commander'}
          {lang === 'ar' && 'أدخل معلوماتك للبدء في الطلب'}
          {lang === 'en' && 'Enter your details to start ordering'}
        </p>
      </div>

      {/* Form */}
      <div className="flex-1 px-6 py-8">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className={cn('block text-sm font-semibold text-[#111828] mb-2', lang === 'ar' && 'text-right')}>
              {tr.firstName}
            </label>
            <input
              type="text"
              inputMode="text"
              autoComplete="given-name"
              autoFocus={false}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tr.firstNamePlaceholder}
              className={inputClass}
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
            />
          </div>

          <div>
            <label className={cn('block text-sm font-semibold text-[#111828] mb-2', lang === 'ar' && 'text-right')}>
              {tr.email}
            </label>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={tr.emailPlaceholder}
              className={inputClass}
              dir="ltr"
            />
            <p className={cn('text-xs text-[#99A1AF] mt-2', lang === 'ar' && 'text-right')}>
              {tr.emailInfo}
            </p>
          </div>

          {error && (
            <p className="text-[#C84B31] text-sm bg-[#C84B31]/10 px-4 py-3 rounded-xl">{error}</p>
          )}

          <button
            type="submit"
            disabled={!isValid || loading}
            className={cn(
              'w-full py-4 rounded-2xl text-base font-bold text-white mt-2',
              'bg-[#C84B31] hover:bg-[#C84B31]/90 active:scale-[0.98]',
              'transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed',
              'flex items-center justify-center gap-2'
            )}
          >
            {loading ? (
              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <>
                {tr.startOrder}
                <svg className={cn('w-5 h-5', lang === 'ar' && 'rotate-180')} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </>
            )}
          </button>
        </form>

        {/* Reassurance */}
        <div className="mt-8 flex flex-col gap-2">
          {[
            lang === 'fr' ? '🔒 Aucun mot de passe, aucune application' : lang === 'ar' ? '🔒 لا كلمة مرور، لا تطبيق' : '🔒 No password, no app',
            lang === 'fr' ? '📧 Reçu envoyé par email après paiement' : lang === 'ar' ? '📧 إيصال يُرسل بالبريد بعد الدفع' : '📧 Receipt sent by email after payment',
          ].map((text, i) => (
            <p key={i} className={cn('text-xs text-[#99A1AF]', lang === 'ar' && 'text-right')}>{text}</p>
          ))}
        </div>
      </div>
    </div>
  )
}
