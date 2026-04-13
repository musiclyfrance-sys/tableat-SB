'use client'
import { useState } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'
import type { CartItem } from './MenuView'

type PayMethod = 'cash' | 'card' | null
type SplitMode = 'all' | 'select'

const TIP_OPTIONS = [5, 10, 20] // MAD fixes

export default function PaymentView({
  cart, lang, customerName,
  onBack, onConfirm,
}: {
  cart: CartItem[]
  lang: Lang
  customerName: string
  onBack: () => void
  onConfirm: (method: 'cash' | 'card', tip: number, selectedIds: string[]) => void
}) {
  const tr = translations[lang]
  const [method, setMethod] = useState<PayMethod>(null)
  const [splitMode, setSplitMode] = useState<SplitMode>('all')
  const [selectedIds, setSelectedIds] = useState<string[]>(cart.map((i) => i.dish.id))
  const [tipAmount, setTipAmount] = useState(0)
  const [customTip, setCustomTip] = useState('')
  const [customTipActive, setCustomTipActive] = useState(false)
  const [loading, setLoading] = useState(false)

  const tableTotal = cart.reduce((s, i) => s + i.qty * i.dish.price, 0)

  const myItems = splitMode === 'all' ? cart : cart.filter((i) => selectedIds.includes(i.dish.id))
  const mySubtotal = myItems.reduce((s, i) => s + i.qty * i.dish.price, 0)

  const activeTip = customTipActive ? (parseFloat(customTip) || 0) : tipAmount
  const grandTotal = mySubtotal + activeTip

  const toggleItem = (dishId: string) => {
    setSelectedIds((prev) =>
      prev.includes(dishId) ? prev.filter((id) => id !== dishId) : [...prev, dishId]
    )
  }

  const handleTipOption = (mad: number) => {
    setTipAmount(mad)
    setCustomTipActive(false)
    setCustomTip('')
  }

  const handleCustomTip = () => {
    setTipAmount(0)
    setCustomTipActive(true)
  }

  const handlePay = async () => {
    if (!method) return
    setLoading(true)
    await new Promise((r) => setTimeout(r, method === 'cash' ? 400 : 800))
    onConfirm(method, activeTip, selectedIds)
  }

  const label = (fr: string, ar: string, en: string) =>
    lang === 'fr' ? fr : lang === 'ar' ? ar : en

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col" dir={lang === 'ar' ? 'rtl' : 'ltr'}>

      {/* ── Header ── */}
      <div className="bg-[#111828] px-4 pt-12 pb-5">
        <div className="flex items-center gap-3 mb-1">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors active:scale-90 flex-shrink-0"
          >
            <svg className={cn('w-4 h-4', lang === 'ar' && 'rotate-180')} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <p className="text-[#99A1AF] text-xs">{customerName}</p>
            <h1 className="text-white text-lg font-bold">{tr.paymentTitle}</h1>
          </div>
        </div>
      </div>

      <div className="flex-1 px-4 py-4 flex flex-col gap-4 pb-36 overflow-y-auto">

        {/* ── Total de la table ── */}
        <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(17,24,40,0.06)] overflow-hidden">
          <div className="px-4 pt-4 pb-2">
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3">
              {label('Total de la table', 'مجموع الطاولة', 'Table total')}
            </p>
            <div className="flex flex-col gap-2">
              {cart.map((item) => (
                <div key={item.dish.id} className={cn('flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
                  <div className={cn('flex items-center gap-2', lang === 'ar' && 'flex-row-reverse')}>
                    {splitMode === 'select' && (
                      <button
                        onClick={() => toggleItem(item.dish.id)}
                        className={cn(
                          'w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all duration-150',
                          selectedIds.includes(item.dish.id)
                            ? 'bg-[#C84B31] border-[#C84B31]'
                            : 'border-[#99A1AF]/40 bg-white'
                        )}
                      >
                        {selectedIds.includes(item.dish.id) && (
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </button>
                    )}
                    <span className={cn('text-sm text-[#99A1AF]', !selectedIds.includes(item.dish.id) && splitMode === 'select' && 'line-through opacity-40')}>
                      <span className="font-bold text-[#C84B31] text-xs">{item.qty}×</span> {item.dish.name}
                    </span>
                  </div>
                  <span className={cn('text-sm font-semibold', !selectedIds.includes(item.dish.id) && splitMode === 'select' ? 'text-[#99A1AF] line-through opacity-40' : 'text-[#111828]')}>
                    {formatPrice(item.qty * item.dish.price)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Total ligne */}
          <div className={cn('border-t border-[#F7F8FA] px-4 py-3 flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
            <span className="text-sm font-bold text-[#99A1AF]">
              {label('Total table', 'مجموع الطاولة', 'Table total')}
            </span>
            <span className="text-base font-black text-[#111828]">{formatPrice(tableTotal)}</span>
          </div>
        </div>

        {/* ── Qui paye ? ── */}
        <div>
          <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-2 px-1">
            {label('Qui paye ?', 'من يدفع؟', 'Who pays?')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => { setSplitMode('all'); setSelectedIds(cart.map((i) => i.dish.id)) }}
              className={cn(
                'bg-white rounded-2xl p-4 text-left transition-all duration-150 active:scale-[0.98] shadow-[0_2px_8px_rgba(17,24,40,0.05)]',
                splitMode === 'all' ? 'ring-2 ring-[#C84B31]' : ''
              )}
            >
              <span className="text-xl mb-2 block">🧾</span>
              <p className="text-sm font-bold text-[#111828] leading-tight">
                {label('Tout payer', 'الدفع الكامل', 'Pay all')}
              </p>
              <p className="text-xs text-[#99A1AF] mt-0.5">
                {label('Je règle l\'addition complète', 'أدفع الفاتورة كاملة', 'I cover the full bill')}
              </p>
            </button>

            <button
              onClick={() => setSplitMode('select')}
              className={cn(
                'bg-white rounded-2xl p-4 text-left transition-all duration-150 active:scale-[0.98] shadow-[0_2px_8px_rgba(17,24,40,0.05)]',
                splitMode === 'select' ? 'ring-2 ring-[#C84B31]' : ''
              )}
            >
              <span className="text-xl mb-2 block">✋</span>
              <p className="text-sm font-bold text-[#111828] leading-tight">
                {label('Mes plats seulement', 'أطباقي فقط', 'My dishes only')}
              </p>
              <p className="text-xs text-[#99A1AF] mt-0.5">
                {label('Je sélectionne ce que j\'ai pris', 'أختار ما طلبته', 'I select what I ordered')}
              </p>
            </button>
          </div>

          {/* Ma part */}
          {splitMode === 'select' && (
            <div className={cn('mt-2 bg-[#C84B31]/5 border border-[#C84B31]/20 rounded-xl px-4 py-3 flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
              <div>
                <p className="text-xs font-semibold text-[#C84B31]">
                  {label('Ma part', 'نصيبي', 'My share')}
                </p>
                <p className="text-[10px] text-[#99A1AF] mt-0.5">
                  {selectedIds.length === 0
                    ? label('Aucun plat sélectionné', 'لم تختر أي طبق', 'No dish selected')
                    : label(`${selectedIds.length} plat${selectedIds.length > 1 ? 's' : ''} sélectionné${selectedIds.length > 1 ? 's' : ''}`, `${selectedIds.length} طبق`, `${selectedIds.length} dish${selectedIds.length > 1 ? 'es' : ''} selected`)}
                </p>
              </div>
              <span className="text-lg font-black text-[#C84B31]">{formatPrice(mySubtotal)}</span>
            </div>
          )}
        </div>

        {/* ── Mode de paiement ── */}
        <div>
          <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-2 px-1">
            {label('Mode de paiement', 'طريقة الدفع', 'Payment method')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {([
              { id: 'cash' as const, emoji: '💵', fr: 'Espèces', ar: 'نقداً', en: 'Cash', desc: { fr: 'Le serveur encaisse', ar: 'سيأتي النادل', en: 'Waiter collects' } },
              { id: 'card' as const, emoji: '💳', fr: 'Carte', ar: 'بطاقة', en: 'Card', desc: { fr: 'Paiement direct', ar: 'دفع مباشر', en: 'Pay directly' } },
            ]).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setMethod(opt.id)}
                className={cn(
                  'bg-white rounded-2xl p-4 text-left transition-all duration-150 active:scale-[0.98] shadow-[0_2px_8px_rgba(17,24,40,0.05)]',
                  method === opt.id ? 'ring-2 ring-[#C84B31]' : ''
                )}
              >
                <span className="text-xl mb-2 block">{opt.emoji}</span>
                <p className="text-sm font-bold text-[#111828]">
                  {lang === 'fr' ? opt.fr : lang === 'ar' ? opt.ar : opt.en}
                </p>
                <p className="text-[10px] text-[#99A1AF] mt-0.5">
                  {lang === 'fr' ? opt.desc.fr : lang === 'ar' ? opt.desc.ar : opt.desc.en}
                </p>
              </button>
            ))}
          </div>

          {/* Cash info */}
          {method === 'cash' && (
            <div className="mt-2 bg-amber-50 border border-amber-200/80 rounded-xl px-4 py-3 flex items-center gap-2.5">
              <span className="text-lg flex-shrink-0">💵</span>
              <p className="text-xs text-amber-700">
                {label(
                  'En appuyant sur le bouton ci-dessous, un serveur viendra à votre table pour encaisser.',
                  'بالضغط على الزر أدناه، سيأتي النادل إلى طاولتك لتحصيل المبلغ.',
                  'By tapping the button below, a waiter will come to your table to collect payment.'
                )}
              </p>
            </div>
          )}
        </div>

        {/* ── Pourboire ── */}
        {method && (
          <div>
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-2 px-1">
              {tr.tip}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {/* 0 = Non merci */}
              <button
                onClick={() => { setTipAmount(0); setCustomTipActive(false); setCustomTip('') }}
                className={cn(
                  'py-3 rounded-xl text-xs font-bold transition-all',
                  tipAmount === 0 && !customTipActive ? 'bg-[#111828] text-white' : 'bg-white text-[#99A1AF] shadow-sm'
                )}
              >
                {tr.tipNone}
              </button>
              {TIP_OPTIONS.map((mad) => (
                <button
                  key={mad}
                  onClick={() => handleTipOption(mad)}
                  className={cn(
                    'py-3 rounded-xl text-xs font-bold transition-all',
                    tipAmount === mad && !customTipActive ? 'bg-[#111828] text-white' : 'bg-white text-[#99A1AF] shadow-sm'
                  )}
                >
                  {mad} MAD
                </button>
              ))}
            </div>

            <button
              onClick={handleCustomTip}
              className={cn(
                'w-full mt-2 py-3 rounded-xl text-xs font-bold transition-all',
                customTipActive ? 'bg-[#111828] text-white' : 'bg-white text-[#99A1AF] shadow-sm'
              )}
            >
              {tr.tipCustom}
            </button>

            {customTipActive && (
              <div className="relative mt-2">
                <input
                  autoFocus
                  type="number"
                  inputMode="decimal"
                  value={customTip}
                  onChange={(e) => setCustomTip(e.target.value)}
                  placeholder="0"
                  className="w-full px-4 py-3 pr-16 rounded-xl text-sm text-[#111828] border border-[#99A1AF]/20 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
                  dir="ltr"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#99A1AF]">MAD</span>
              </div>
            )}
          </div>
        )}

        {/* ── Récap total ── */}
        {method && (
          <div className="bg-[#111828] rounded-2xl p-4">
            <div className="flex flex-col gap-2">
              <div className={cn('flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
                <span className="text-sm text-white/60">{label('Ma part', 'نصيبي', 'My share')}</span>
                <span className="text-sm font-semibold text-white/80">{formatPrice(mySubtotal)}</span>
              </div>
              {activeTip > 0 && (
                <div className={cn('flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
                  <span className="text-sm text-white/60">{tr.tipAmount}</span>
                  <span className="text-sm font-semibold text-white/80">{formatPrice(activeTip)}</span>
                </div>
              )}
              <div className={cn('flex items-center justify-between border-t border-white/10 pt-2 mt-1', lang === 'ar' && 'flex-row-reverse')}>
                <span className="text-base font-bold text-white">{tr.grandTotal}</span>
                <span className="text-2xl font-black text-white">{formatPrice(grandTotal)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── CTA fixed ── */}
      {method && (
        <div className="fixed bottom-0 inset-x-0 px-4 pb-8 pt-2 max-w-md mx-auto">
          <button
            onClick={handlePay}
            disabled={loading || (splitMode === 'select' && selectedIds.length === 0)}
            className={cn(
              'w-full py-4 rounded-2xl font-bold text-base shadow-xl active:scale-[0.98] transition-all',
              'flex items-center justify-center gap-2',
              method === 'card'
                ? 'bg-[#C84B31] text-white shadow-[#C84B31]/30'
                : 'bg-[#111828] text-white',
              (loading || (splitMode === 'select' && selectedIds.length === 0)) && 'opacity-50'
            )}
          >
            {loading ? (
              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : method === 'card' ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                {tr.payNow} — {formatPrice(grandTotal)}
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {tr.callServerPay} — {formatPrice(grandTotal)}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
