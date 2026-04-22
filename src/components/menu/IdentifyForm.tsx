'use client'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'

// Identification simplifiée (avril 2026, retour terrain) :
// - Prénom seulement → friction minimale au scan
// - Email déplacé post-paiement (ConfirmationView) en optionnel
export default function IdentifyForm({
  lang,
  restaurantName,
  onSubmit,
  defaultName,
}: {
  lang: Lang
  restaurantName: string
  onSubmit: (name: string) => Promise<void>
  defaultName?: string
}) {
  const tr = translations[lang]
  const [name, setName] = useState(defaultName ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isValid = name.trim().length >= 2

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isValid) return
    setLoading(true)
    setError('')
    try {
      await onSubmit(name.trim())
    } catch {
      setError(
        lang === 'fr' ? 'Une erreur est survenue. Réessayez.'
        : lang === 'ar' ? 'حدث خطأ. حاول مرة أخرى.'
        : 'Something went wrong. Try again.',
      )
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F7F8FA]">
      {/* Header */}
      <div className="bg-[#111828] px-6 pt-14 pb-10">
        <p className="text-[#C84B31] text-sm font-semibold mb-2">{restaurantName}</p>
        <h1 className="text-white text-3xl font-bold leading-tight">
          {tr.welcome} 👋
        </h1>
        <p className="text-[#99A1AF] text-sm mt-2">
          {tr.identifyPrompt}
        </p>
      </div>

      {/* Form */}
      <div className="flex-1 px-6 py-10">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className={cn(
              'block text-base font-semibold text-[#111828] mb-3',
              lang === 'ar' && 'text-right'
            )}>
              {tr.firstName}
            </label>
            <input
              type="text"
              inputMode="text"
              autoComplete="given-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tr.firstNamePlaceholder}
              className={cn(
                // Input volumineux, lisibilité maximale pour personnes peu à l'aise avec le digital
                'w-full px-5 py-5 rounded-2xl text-xl font-semibold text-[#111828] placeholder-[#99A1AF]/50',
                'border-2 border-[#99A1AF]/15 focus:outline-none focus:ring-4 focus:ring-[#C84B31]/20 focus:border-[#C84B31]',
                'bg-white transition-all duration-200 shadow-sm',
                lang === 'ar' && 'text-right'
              )}
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
              maxLength={40}
            />
          </div>

          {error && (
            <p className="text-[#C84B31] text-sm bg-[#C84B31]/10 px-4 py-3 rounded-xl">{error}</p>
          )}

          <button
            type="submit"
            disabled={!isValid || loading}
            className={cn(
              'w-full py-5 rounded-2xl text-lg font-bold text-white mt-2',
              'bg-[#C84B31] hover:bg-[#C84B31]/90 active:scale-[0.98]',
              'transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed',
              'flex items-center justify-center gap-2 shadow-lg shadow-[#C84B31]/25'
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
        <div className="mt-10 flex flex-col items-start gap-2">
          <p className={cn('text-xs text-[#99A1AF]', lang === 'ar' && 'text-right w-full')}>
            🔒 {tr.identifyReassure}
          </p>
        </div>
      </div>
    </div>
  )
}
