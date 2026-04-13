'use client'
import { useEffect, useState } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'
import type { CartItem } from './MenuView'

function StarReview({ gmbUrl, lang }: { gmbUrl: string; lang: Lang }) {
  const [hovered, setHovered] = useState(0)
  const [clicked, setClicked] = useState(false)

  const handleStar = (n: number) => {
    setClicked(true)
    setHovered(n)
    setTimeout(() => window.open(gmbUrl, '_blank', 'noopener'), 180)
  }

  const label =
    lang === 'ar' ? 'أعطنا رأيك ⭐' : lang === 'en' ? 'Leave us a review ⭐' : 'Donnez-nous un avis ⭐'
  const sub =
    lang === 'ar' ? 'تجربتك تهمنا — اضغط على نجمة للتقييم على Google'
    : lang === 'en' ? 'Your experience matters — tap a star to review on Google'
    : 'Votre avis compte — cliquez sur une étoile pour noter sur Google'

  return (
    <div className={cn(
      'mt-6 w-full rounded-2xl bg-gradient-to-br from-[#C84B31] to-[#e05c3f] p-5 text-center shadow-xl shadow-[#C84B31]/25',
      'transition-all duration-300',
      clicked && 'scale-[0.98] opacity-80'
    )}>
      <p className="text-white font-bold text-base mb-1">{label}</p>
      <p className="text-white/70 text-xs mb-4">{sub}</p>

      {/* Étoiles interactives */}
      <div className="flex items-center justify-center gap-2 mb-4">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => !clicked && setHovered(0)}
            onClick={() => handleStar(n)}
            className="transition-all duration-150 active:scale-110"
            aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
          >
            <svg
              viewBox="0 0 24 24"
              className={cn(
                'w-10 h-10 transition-all duration-150 drop-shadow-md',
                n <= hovered ? 'fill-yellow-300 scale-110' : 'fill-white/30'
              )}
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </button>
        ))}
      </div>

      <button
        onClick={() => window.open(gmbUrl, '_blank', 'noopener')}
        className="w-full py-3 rounded-xl bg-white/15 border border-white/25 text-white text-sm font-semibold hover:bg-white/25 transition-colors active:scale-[0.98]"
      >
        {lang === 'ar' ? 'فتح Google My Business' : lang === 'en' ? 'Open Google My Business' : 'Ouvrir Google My Business'}
      </button>
    </div>
  )
}

export default function ConfirmationView({
  cart, lang, customerEmail, tipAmount, method, gmbUrl,
  onReorder,
}: {
  cart: CartItem[]
  lang: Lang
  customerEmail: string
  tipAmount: number
  method: 'cash' | 'card'
  gmbUrl?: string | null
  onReorder: () => void
}) {
  const tr = translations[lang]
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60)
    return () => clearTimeout(t)
  }, [])

  const subtotal = cart.reduce((s, i) => s + i.qty * i.dish.price, 0)
  const grand = subtotal + tipAmount

  return (
    <div
      className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center px-6 text-center"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      {/* Checkmark animé */}
      <div
        className={cn(
          'transition-all duration-700 ease-out',
          visible ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        )}
      >
        <div className="w-24 h-24 rounded-full bg-green-500 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-green-500/30">
          <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      </div>

      <div
        className={cn(
          'transition-all duration-700 delay-200 ease-out',
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        )}
      >
        <h1 className="text-[#111828] text-2xl font-bold mb-2">
          {method === 'card' ? tr.paymentConfirmed : tr.orderConfirmed}
        </h1>
        <p className="text-[#99A1AF] text-sm leading-relaxed">
          {method === 'card' ? tr.paymentConfirmedDesc : tr.orderConfirmedDesc}
        </p>

        {/* Reçu */}
        <div className="mt-6 bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(17,24,40,0.07)] text-left w-full max-w-xs mx-auto">
          <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3 text-center">
            {lang === 'fr' ? 'Récapitulatif' : lang === 'ar' ? 'الملخص' : 'Summary'}
          </p>
          <div className="flex flex-col gap-1.5 mb-3">
            {cart.map((item) => (
              <div key={item.dish.id} className={cn('flex items-center justify-between text-sm', lang === 'ar' && 'flex-row-reverse')}>
                <span className="text-[#99A1AF]">{item.qty}× {item.dish.name}</span>
                <span className="font-semibold text-[#111828]">{formatPrice(item.qty * item.dish.price)}</span>
              </div>
            ))}
          </div>
          {tipAmount > 0 && (
            <div className={cn('flex items-center justify-between text-sm border-t border-[#F7F8FA] pt-2 mb-1', lang === 'ar' && 'flex-row-reverse')}>
              <span className="text-[#99A1AF]">{tr.tipAmount}</span>
              <span className="font-semibold text-[#111828]">{formatPrice(tipAmount)}</span>
            </div>
          )}
          <div className={cn('flex items-center justify-between border-t border-[#F7F8FA] pt-2 mt-1', lang === 'ar' && 'flex-row-reverse')}>
            <span className="text-sm font-bold text-[#111828]">{tr.grandTotal}</span>
            <span className="text-base font-black text-[#C84B31]">{formatPrice(grand)}</span>
          </div>
        </div>

        {/* Email receipt */}
        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#99A1AF]">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <span>{tr.receiptSent} <strong className="text-[#111828]">{customerEmail}</strong></span>
        </div>

        {/* Cash info */}
        {method === 'cash' && (
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-700">
            {lang === 'fr' ? '💵 Le serveur passera bientôt encaisser votre addition. Merci de patienter.' : lang === 'ar' ? '💵 سيأتي النادل قريباً لتحصيل مبلغك. شكراً لصبرك.' : '💵 The waiter will come shortly to collect your payment. Thank you for waiting.'}
          </div>
        )}

        {/* CTA Google My Business */}
        {gmbUrl && <StarReview gmbUrl={gmbUrl} lang={lang} />}

        {/* Reorder */}
        <button
          onClick={onReorder}
          className="mt-4 w-full py-4 rounded-2xl font-bold text-sm text-[#111828] bg-white border border-[#99A1AF]/20 shadow-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          {tr.reorder}
        </button>

        {/* Powered by */}
        <p className="text-[#99A1AF]/40 text-xs mt-8">Powered by Tableat</p>
      </div>
    </div>
  )
}
