'use client'
import { useState, useRef } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'
import type { CartItem } from './MenuView'
import { cartLineUnitPrice } from './MenuView'

export default function CartSheet({
  cart, lang,
  onClose, onConfirmOrder, onCartChange,
}: {
  cart: CartItem[]
  lang: Lang
  onClose: () => void
  onConfirmOrder: () => Promise<void>
  onCartChange: (cart: CartItem[]) => void
}) {
  const tr = translations[lang]
  const [noteOpen, setNoteOpen] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const sheetRef = useRef<HTMLDivElement>(null)

  // Total panier = somme des (prix unitaire ligne × qty). Le prix unitaire ligne
  // inclut déjà les suppléments modifiers (via cartLineUnitPrice).
  const subtotal   = cart.reduce((s, i) => s + i.qty * cartLineUnitPrice(i), 0)
  const totalItems = cart.reduce((s, i) => s + i.qty, 0)

  // Helpers pour modifier le panier — indexés par lineId (unique par combo de
  // modifiers, pas par dish.id — sinon deux variantes d'un même plat seraient
  // fusionnées).
  const onIncrease = (lineId: string) => {
    onCartChange(cart.map((i) => i.lineId === lineId ? { ...i, qty: i.qty + 1 } : i))
  }
  const onDecrease = (lineId: string) => {
    const next = cart
      .map((i) => i.lineId === lineId ? { ...i, qty: i.qty - 1 } : i)
      .filter((i) => i.qty > 0)
    onCartChange(next)
  }
  const onNoteChange = (lineId: string, note: string) => {
    onCartChange(cart.map((i) => i.lineId === lineId ? { ...i, note } : i))
  }

  const handleSend = async () => {
    setSending(true)
    setSendError(null)
    try {
      await onConfirmOrder()
    } catch (err: any) {
      console.error('Erreur envoi commande:', err)
      setSendError(
        lang === 'fr'
          ? 'Une erreur est survenue. Vérifiez votre connexion et réessayez.'
          : lang === 'ar'
          ? 'حدث خطأ. تحقق من اتصالك وحاول مرة أخرى.'
          : 'An error occurred. Check your connection and try again.'
      )
    } finally {
      setSending(false)
    }
  }

  if (cart.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-white">
        <div
          className="flex flex-col h-full max-w-md mx-auto w-full"
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
          <div className="px-5 pt-4 pb-4 border-b border-[#F7F8FA] flex-shrink-0">
            <div className={cn('flex items-center justify-between gap-3', lang === 'ar' && 'flex-row-reverse')}>
              <h2 className="text-[#111828] text-lg font-bold">{tr.cartTitle}</h2>
              <span className="text-sm text-[#99A1AF] font-medium">0</span>
            </div>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6">
            <div className="w-16 h-16 bg-[#F7F8FA] rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <p className="text-[#111828] font-bold text-lg">{tr.cartEmpty}</p>
          </div>
          <div
            className="px-5 pt-3 border-t border-[#F7F8FA] flex-shrink-0"
            style={{ paddingBottom: 'max(1.75rem, env(safe-area-inset-bottom))' }}
          >
            <button
              onClick={onClose}
              className="w-full py-4 rounded-2xl font-bold text-base bg-[#111828] text-white active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <svg className={cn('w-5 h-5', lang === 'ar' && 'rotate-180')} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 19l-7-7 7-7" />
              </svg>
              {lang === 'fr' ? 'Retour au menu' : lang === 'ar' ? 'العودة إلى القائمة' : 'Back to menu'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white">
      {/* Plein écran (pas de backdrop/sheet) — feedback Yassir : les coins arrondis en haut étaient moches sur mobile */}
      <div
        ref={sheetRef}
        className="flex flex-col h-full max-w-md mx-auto w-full"
        style={{
          animation: 'slideUp 0.3s cubic-bezier(0.32, 0.72, 0, 1)',
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        {/* Header (sans handle car plus de sheet) */}
        <div className="px-5 pt-4 pb-4 border-b border-[#F7F8FA] flex-shrink-0">
          <div className={cn('flex items-center justify-between gap-3', lang === 'ar' && 'flex-row-reverse')}>
            <h2 className="text-[#111828] text-lg font-bold">{tr.cartTitle}</h2>
            <span className="text-sm text-[#99A1AF] font-medium">
              {totalItems} {totalItems > 1 ? tr.itemsInCartPlural : tr.itemsInCart}
            </span>
          </div>
        </div>

        {/* Items — scrollable */}
        <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-3" style={{ overscrollBehavior: 'contain' }}>
          {cart.map((item) => {
            const isNoteOpen = noteOpen === item.lineId
            const unitPrice = cartLineUnitPrice(item)
            return (
              <div key={item.lineId} className="bg-[#F7F8FA] rounded-2xl p-4 transition-all">
                <div className={cn('flex items-center gap-3', lang === 'ar' && 'flex-row-reverse')}>
                  {/* Photo */}
                  <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0">
                    {item.dish.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.dish.photoUrl} alt={item.dish.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-amber-800 to-orange-600 flex items-center justify-center">
                        <span className="text-xl opacity-70">🍽️</span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className={cn('flex-1 min-w-0', lang === 'ar' && 'text-right')}>
                    <p className="text-[#111828] font-semibold text-sm leading-snug line-clamp-1">{item.dish.name}</p>
                    <p className="text-[#C84B31] font-black text-sm mt-0.5">{formatPrice(unitPrice * item.qty)}</p>
                  </div>

                  {/* Qty */}
                  <div className="flex items-center gap-2 bg-[#111828] rounded-full px-1 py-1 flex-shrink-0">
                    <button onClick={() => onDecrease(item.lineId)}
                      className="w-7 h-7 flex items-center justify-center text-white active:scale-90 transition-transform">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
                      </svg>
                    </button>
                    <span className="text-white text-sm font-bold w-4 text-center">{item.qty}</span>
                    <button onClick={() => onIncrease(item.lineId)}
                      className="w-7 h-7 flex items-center justify-center text-white active:scale-90 transition-transform">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Modifiers choisis (affichage compact) */}
                {item.selectedModifiers.length > 0 && (
                  <div className={cn('mt-3 flex flex-wrap gap-1.5', lang === 'ar' && 'justify-end')}>
                    {item.selectedModifiers.map((m, idx) => (
                      <span
                        key={`${item.lineId}-mod-${idx}`}
                        className="inline-flex items-center gap-1 bg-white border border-[#E5E7EB] rounded-full px-2 py-0.5 text-[10px] font-semibold text-[#111828]"
                      >
                        <span className="text-[#99A1AF] uppercase tracking-wide text-[9px]">
                          {m.groupName}
                        </span>
                        <span>·</span>
                        <span>{m.optionName}</span>
                        {m.priceDelta !== 0 && (
                          <span className={cn('ml-0.5 font-black', m.priceDelta > 0 ? 'text-[#C84B31]' : 'text-green-600')}>
                            {m.priceDelta > 0 ? '+' : ''}{formatPrice(m.priceDelta)}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                )}

                {/* Note */}
                {isNoteOpen ? (
                  <div className="mt-3">
                    <input
                      autoFocus
                      type="text"
                      value={item.note}
                      onChange={(e) => onNoteChange(item.lineId, e.target.value)}
                      placeholder={tr.notePlaceholder}
                      className={cn(
                        'w-full px-3 py-2.5 text-sm text-[#111828] placeholder-[#99A1AF]/70',
                        'bg-white border border-[#99A1AF]/20 rounded-xl',
                        'focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30',
                        lang === 'ar' && 'text-right'
                      )}
                      dir={lang === 'ar' ? 'rtl' : 'ltr'}
                      onBlur={() => setNoteOpen(null)}
                      onKeyDown={(e) => e.key === 'Enter' && setNoteOpen(null)}
                    />
                  </div>
                ) : (
                  <button
                    onClick={() => setNoteOpen(item.lineId)}
                    className={cn(
                      'mt-2.5 flex items-center gap-1.5 text-xs transition-colors',
                      item.note ? 'text-[#111828]' : 'text-[#99A1AF] hover:text-[#111828]',
                      lang === 'ar' && 'flex-row-reverse w-full justify-end'
                    )}
                  >
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    {item.note
                      ? <span className="italic">&quot;{item.note}&quot;</span>
                      : <span>{tr.notePlaceholder}</span>
                    }
                  </button>
                )}
              </div>
            )
          })}

          {/* Note info */}
          <p className={cn('text-xs text-[#99A1AF] px-1 pb-2', lang === 'ar' && 'text-right')}>
            {lang === 'fr' ? '💡 Appuyez sur un plat pour ajouter une note (sans harissa, allergie…)'
              : lang === 'ar' ? '💡 اضغط على أي طبق لإضافة ملاحظة'
              : '💡 Tap any dish to add a note (no chili, allergy…)'}
          </p>
        </div>

        {/* Footer : total + retour carré (gauche) + CTA envoyer (droite) */}
        <div
          className="px-5 pt-4 border-t border-[#F7F8FA] flex-shrink-0"
          style={{ paddingBottom: 'max(1.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className={cn('flex items-center justify-between mb-4', lang === 'ar' && 'flex-row-reverse')}>
            <span className="text-sm font-semibold text-[#99A1AF]">{tr.total}</span>
            <span className="text-xl font-black text-[#111828]">{formatPrice(subtotal)}</span>
          </div>
          {sendError && (
            <div className="mb-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-xs text-red-600 font-medium">{sendError}</p>
            </div>
          )}
          <div className={cn('flex gap-2', lang === 'ar' && 'flex-row-reverse')}>
            <button
              onClick={onClose}
              aria-label={lang === 'fr' ? 'Retour au menu' : lang === 'ar' ? 'رجوع' : 'Back'}
              disabled={sending}
              className="w-14 flex-shrink-0 rounded-2xl bg-[#F7F8FA] text-[#111828] flex items-center justify-center active:scale-95 transition-all disabled:opacity-50"
            >
              <svg className={cn('w-5 h-5', lang === 'ar' && 'rotate-180')} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={handleSend}
              disabled={sending}
              className="flex-1 bg-[#C84B31] text-white py-4 rounded-2xl font-bold text-base shadow-xl shadow-[#C84B31]/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {sending ? (
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  {lang === 'fr' ? 'Envoyer à la cuisine 🍳' : lang === 'ar' ? 'أرسل إلى المطبخ 🍳' : 'Send to kitchen 🍳'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
