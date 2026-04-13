'use client'
import { useState } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'
import type { CartItem } from './MenuView'

type PayMethod = 'cash' | 'card' | null
type TipOption = 0 | 5 | 10 | 20 | 'custom'

export default function PaymentView({
  cart, lang, customerName,
  onConfirm,
}: {
  cart: CartItem[]
  lang: Lang
  customerName: string
  onConfirm: (method: 'cash' | 'card', tip: number) => void
}) {
  const tr = translations[lang]
  const [method, setMethod] = useState<PayMethod>(null)
  const [tipOption, setTipOption] = useState<TipOption>(0)
  const [customTip, setCustomTip] = useState('')
  const [loading, setLoading] = useState(false)

  const subtotal = cart.reduce((s, i) => s + i.qty * i.dish.price, 0)

  const tipAmount = (() => {
    if (tipOption === 'custom') return parseFloat(customTip) || 0
    return Math.round(subtotal * tipOption / 100)
  })()

  const grandTotal = subtotal + tipAmount

  const handlePay = async () => {
    if (!method) return
    setLoading(true)
    await new Promise((r) => setTimeout(r, method === 'cash' ? 400 : 900))
    onConfirm(method, tipAmount)
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col" dir={lang === 'ar' ? 'rtl' : 'ltr'}>

      {/* Header */}
      <div className="bg-[#111828] px-5 pt-12 pb-6">
        <p className="text-[#99A1AF] text-xs mb-1">
          {lang === 'fr' ? `Bonjour, ${customerName}` : lang === 'ar' ? `مرحباً ${customerName}` : `Hi, ${customerName}`}
        </p>
        <h1 className="text-white text-xl font-bold">{tr.paymentTitle}</h1>
      </div>

      <div className="flex-1 px-4 py-5 flex flex-col gap-4 pb-32">

        {/* Récapitulatif commande */}
        <div className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(17,24,40,0.06)]">
          <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3">
            {lang === 'fr' ? 'Votre commande' : lang === 'ar' ? 'طلبك' : 'Your order'}
          </p>
          <div className="flex flex-col gap-2">
            {cart.map((item) => (
              <div key={item.dish.id} className={cn('flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
                <span className="text-sm text-[#111828]">
                  <span className="font-bold text-[#C84B31]">{item.qty}×</span> {item.dish.name}
                </span>
                <span className="text-sm font-semibold text-[#111828]">{formatPrice(item.qty * item.dish.price)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Mode de paiement */}
        <div className="flex flex-col gap-3">
          {/* Cash */}
          <button
            onClick={() => setMethod('cash')}
            className={cn(
              'bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(17,24,40,0.06)] flex items-center gap-4 transition-all duration-150 active:scale-[0.98]',
              lang === 'ar' && 'flex-row-reverse',
              method === 'cash'
                ? 'ring-2 ring-[#C84B31] shadow-[0_0_0_2px_rgba(200,75,49,0.15)]'
                : 'border border-transparent'
            )}
          >
            <div className={cn(
              'w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0',
              method === 'cash' ? 'bg-[#C84B31]/10' : 'bg-[#F7F8FA]'
            )}>
              💵
            </div>
            <div className={cn('flex-1 text-left', lang === 'ar' && 'text-right')}>
              <p className="text-[#111828] font-bold">{tr.payByCash}</p>
              <p className="text-xs text-[#99A1AF] mt-0.5">{tr.payByCashDesc}</p>
            </div>
            <div className={cn(
              'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0',
              method === 'cash' ? 'border-[#C84B31] bg-[#C84B31]' : 'border-[#99A1AF]/40'
            )}>
              {method === 'cash' && (
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
          </button>

          {/* Card */}
          <button
            onClick={() => setMethod('card')}
            className={cn(
              'bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(17,24,40,0.06)] flex items-center gap-4 transition-all duration-150 active:scale-[0.98]',
              lang === 'ar' && 'flex-row-reverse',
              method === 'card'
                ? 'ring-2 ring-[#C84B31] shadow-[0_0_0_2px_rgba(200,75,49,0.15)]'
                : 'border border-transparent'
            )}
          >
            <div className={cn(
              'w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0',
              method === 'card' ? 'bg-[#C84B31]/10' : 'bg-[#F7F8FA]'
            )}>
              💳
            </div>
            <div className={cn('flex-1 text-left', lang === 'ar' && 'text-right')}>
              <p className="text-[#111828] font-bold">{tr.payByCard}</p>
              <p className="text-xs text-[#99A1AF] mt-0.5">{tr.payByCardDesc}</p>
            </div>
            <div className={cn(
              'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0',
              method === 'card' ? 'border-[#C84B31] bg-[#C84B31]' : 'border-[#99A1AF]/40'
            )}>
              {method === 'card' && (
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
          </button>
        </div>

        {/* Pourboire */}
        {method && (
          <div className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(17,24,40,0.06)]">
            <p className={cn('text-sm font-bold text-[#111828] mb-3', lang === 'ar' && 'text-right')}>{tr.tip}</p>
            <div className="grid grid-cols-4 gap-2 mb-3">
              {([0, 5, 10, 20] as const).map((pct) => (
                <button
                  key={pct}
                  onClick={() => setTipOption(pct)}
                  className={cn(
                    'py-2.5 rounded-xl text-sm font-bold transition-all duration-150',
                    tipOption === pct
                      ? 'bg-[#111828] text-white'
                      : 'bg-[#F7F8FA] text-[#99A1AF] hover:bg-[#99A1AF]/10'
                  )}
                >
                  {pct === 0 ? tr.tipNone : `${pct}%`}
                </button>
              ))}
            </div>
            <button
              onClick={() => setTipOption('custom')}
              className={cn(
                'w-full py-2.5 rounded-xl text-sm font-bold transition-all duration-150',
                tipOption === 'custom'
                  ? 'bg-[#111828] text-white'
                  : 'bg-[#F7F8FA] text-[#99A1AF] hover:bg-[#99A1AF]/10'
              )}
            >
              {tr.tipCustom}
            </button>

            {tipOption === 'custom' && (
              <div className="mt-3 relative">
                <input
                  type="number"
                  inputMode="decimal"
                  value={customTip}
                  onChange={(e) => setCustomTip(e.target.value)}
                  placeholder={tr.tipInMad}
                  className={cn(
                    'w-full px-4 py-3 pr-16 rounded-xl text-sm text-[#111828] placeholder-[#99A1AF]/60',
                    'border border-[#99A1AF]/20 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30',
                    'bg-[#F7F8FA]'
                  )}
                  dir="ltr"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#99A1AF]">MAD</span>
              </div>
            )}

            {tipAmount > 0 && (
              <p className={cn('text-xs text-[#99A1AF] mt-2', lang === 'ar' && 'text-right')}>
                {lang === 'fr' ? `Pourboire : ${formatPrice(tipAmount)}` : lang === 'ar' ? `الإكرامية : ${formatPrice(tipAmount)}` : `Tip: ${formatPrice(tipAmount)}`}
              </p>
            )}
          </div>
        )}

        {/* Total */}
        {method && (
          <div className="bg-[#111828] rounded-2xl p-4 flex flex-col gap-2">
            <div className={cn('flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
              <span className="text-sm text-white/60">{tr.subtotal}</span>
              <span className="text-sm font-semibold text-white/80">{formatPrice(subtotal)}</span>
            </div>
            {tipAmount > 0 && (
              <div className={cn('flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
                <span className="text-sm text-white/60">{tr.tipAmount}</span>
                <span className="text-sm font-semibold text-white/80">{formatPrice(tipAmount)}</span>
              </div>
            )}
            <div className={cn('flex items-center justify-between border-t border-white/10 pt-2 mt-1', lang === 'ar' && 'flex-row-reverse')}>
              <span className="text-base font-bold text-white">{tr.grandTotal}</span>
              <span className="text-xl font-black text-white">{formatPrice(grandTotal)}</span>
            </div>
          </div>
        )}
      </div>

      {/* CTA fixe en bas */}
      {method && (
        <div className="fixed bottom-0 inset-x-0 p-4 max-w-md mx-auto">
          <button
            onClick={handlePay}
            disabled={loading}
            className={cn(
              'w-full py-4 rounded-2xl font-bold text-base shadow-xl transition-all duration-150 active:scale-[0.98]',
              'flex items-center justify-center gap-2',
              method === 'card'
                ? 'bg-[#C84B31] text-white shadow-[#C84B31]/30'
                : 'bg-[#111828] text-white',
              loading && 'opacity-70'
            )}
          >
            {loading ? (
              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <>
                {method === 'card' ? (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                    {tr.payNow}
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                    {tr.callServerPay}
                  </>
                )}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
