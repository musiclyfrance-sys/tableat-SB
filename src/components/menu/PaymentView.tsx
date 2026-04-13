'use client'
import { useState } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'
import type { CartItem } from './MenuView'

type PayMethod = 'cash' | 'card' | null
type SplitMode = 'all' | 'select'

export default function PaymentView({
  cart, lang, customerName,
  onBack, onConfirm,
}: {
  cart: CartItem[]
  lang: Lang
  customerName: string
  onBack: () => void
  onConfirm: (method: 'cash' | 'card', tip: number, selectedQty: Record<string, number>) => void
}) {
  const tr = translations[lang]

  // selectedQty: pour chaque dish.id, combien on paye (0 = pas moi, jusqu'à item.qty)
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>(
    Object.fromEntries(cart.map((i) => [i.dish.id, i.qty]))
  )
  const [splitMode, setSplitMode] = useState<SplitMode>('all')
  const [method, setMethod] = useState<PayMethod>(null)
  const [tipFixed, setTipFixed] = useState<number | null>(null) // null = "non merci"
  const [customTip, setCustomTip] = useState('')
  const [customTipActive, setCustomTipActive] = useState(false)
  const [loading, setLoading] = useState(false)

  const tableTotal = cart.reduce((s, i) => s + i.qty * i.dish.price, 0)

  // Ma part selon le mode choisi
  const mySubtotal = splitMode === 'all'
    ? tableTotal
    : cart.reduce((s, i) => s + (selectedQty[i.dish.id] ?? 0) * i.dish.price, 0)

  // Pourboire : toujours >= 0
  const activeTip = Math.max(0,
    customTipActive ? (parseFloat(customTip.replace(',', '.')) || 0) : (tipFixed ?? 0)
  )

  const grandTotal = mySubtotal + activeTip

  const canPay = method !== null && (splitMode === 'all' || mySubtotal > 0)

  // ── Helpers ──
  const setQty = (dishId: string, val: number, max: number) => {
    setSelectedQty((prev) => ({ ...prev, [dishId]: Math.min(max, Math.max(0, val)) }))
  }

  const handleTip = (mad: number) => {
    setTipFixed(mad)
    setCustomTipActive(false)
    setCustomTip('')
  }

  const handleCustomTipActivate = () => {
    setTipFixed(null)
    setCustomTipActive(true)
  }

  const handlePay = async () => {
    if (!method || !canPay) return
    setLoading(true)
    await new Promise((r) => setTimeout(r, method === 'cash' ? 400 : 800))
    onConfirm(method, activeTip, selectedQty)
  }

  const label = (fr: string, ar: string, en: string) =>
    lang === 'fr' ? fr : lang === 'ar' ? ar : en

  // Nombre de plats sélectionnés en mode "select"
  const selectedCount = Object.values(selectedQty).reduce((s, v) => s + v, 0)

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col" dir={lang === 'ar' ? 'rtl' : 'ltr'}>

      {/* ── Header ── */}
      <div className="bg-[#111828] px-4 pt-12 pb-5 flex-shrink-0">
        <div className="flex items-center gap-3">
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

      {/* ── Scrollable content ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4 pb-10">

        {/* Total de la table */}
        <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(17,24,40,0.06)] overflow-hidden">
          <div className="px-4 pt-4 pb-2">
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3">
              {label('Total de la table', 'مجموع الطاولة', 'Table total')}
            </p>

            <div className="flex flex-col gap-3">
              {cart.map((item) => {
                const qtyPaying = selectedQty[item.dish.id] ?? 0
                const isPaying = splitMode === 'all' || qtyPaying > 0
                const linePrice = splitMode === 'all'
                  ? item.qty * item.dish.price
                  : qtyPaying * item.dish.price

                return (
                  <div key={item.dish.id}>
                    <div className={cn('flex items-center gap-3', lang === 'ar' && 'flex-row-reverse')}>
                      {/* Nom + qty totale */}
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          'text-sm font-medium leading-tight',
                          !isPaying && splitMode === 'select' ? 'text-[#99A1AF] line-through' : 'text-[#111828]'
                        )}>
                          <span className="text-[#C84B31] font-bold text-xs mr-1">{item.qty}×</span>
                          {item.dish.name}
                        </p>
                        {item.qty > 1 && splitMode === 'select' && (
                          <p className="text-[10px] text-[#99A1AF] mt-0.5">
                            {label(`${item.qty} disponibles`, `${item.qty} متاح`, `${item.qty} available`)}
                          </p>
                        )}
                      </div>

                      {/* Selecteur de quantité en mode "select" */}
                      {splitMode === 'select' ? (
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <div className="flex items-center gap-1 bg-[#F7F8FA] rounded-xl px-1.5 py-1 border border-[#99A1AF]/15">
                            <button
                              onClick={() => setQty(item.dish.id, qtyPaying - 1, item.qty)}
                              disabled={qtyPaying === 0}
                              className="w-6 h-6 flex items-center justify-center text-[#111828] disabled:opacity-30 active:scale-90 transition-all rounded-lg hover:bg-white"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
                              </svg>
                            </button>
                            <span className={cn(
                              'text-sm font-bold w-5 text-center transition-all',
                              qtyPaying === 0 ? 'text-[#99A1AF]' : 'text-[#111828]'
                            )}>{qtyPaying}</span>
                            <button
                              onClick={() => setQty(item.dish.id, qtyPaying + 1, item.qty)}
                              disabled={qtyPaying === item.qty}
                              className="w-6 h-6 flex items-center justify-center text-[#111828] disabled:opacity-30 active:scale-90 transition-all rounded-lg hover:bg-white"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                              </svg>
                            </button>
                          </div>
                          <span className={cn(
                            'text-sm font-bold w-16 text-right',
                            !isPaying ? 'text-[#99A1AF]' : 'text-[#111828]'
                          )}>
                            {isPaying ? formatPrice(linePrice) : '—'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm font-bold text-[#111828] flex-shrink-0">
                          {formatPrice(linePrice)}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Ligne total table */}
          <div className={cn('border-t border-[#F7F8FA] px-4 py-3 flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
            <span className="text-sm font-bold text-[#99A1AF]">
              {label('Total table', 'مجموع الطاولة', 'Table total')}
            </span>
            <span className="text-base font-black text-[#111828]">{formatPrice(tableTotal)}</span>
          </div>
        </div>

        {/* Qui paye ? */}
        <div>
          <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-2 px-1">
            {label('Qui paye ?', 'من يدفع؟', 'Who pays?')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setSplitMode('all')}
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
              onClick={() => {
                setSplitMode('select')
                // Reset to 0 for all items when switching to select mode
                setSelectedQty(Object.fromEntries(cart.map((i) => [i.dish.id, 0])))
              }}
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
                {label('Je choisis combien je paye', 'أختار كم أدفع', 'I choose how much I pay')}
              </p>
            </button>
          </div>

          {/* Ma part (mode select) */}
          {splitMode === 'select' && (
            <div className={cn('mt-2 rounded-xl px-4 py-3 flex items-center justify-between transition-all', lang === 'ar' && 'flex-row-reverse',
              mySubtotal > 0 ? 'bg-[#C84B31]/5 border border-[#C84B31]/20' : 'bg-[#F7F8FA] border border-[#99A1AF]/10'
            )}>
              <div>
                <p className={cn('text-xs font-semibold', mySubtotal > 0 ? 'text-[#C84B31]' : 'text-[#99A1AF]')}>
                  {label('Ma part', 'نصيبي', 'My share')}
                </p>
                <p className="text-[10px] text-[#99A1AF] mt-0.5">
                  {selectedCount === 0
                    ? label('Aucun plat sélectionné', 'لم تختر أي طبق', 'No dish selected')
                    : label(`${selectedCount} portion${selectedCount > 1 ? 's' : ''} sélectionnée${selectedCount > 1 ? 's' : ''}`, `${selectedCount} حصة`, `${selectedCount} portion${selectedCount > 1 ? 's' : ''} selected`)}
                </p>
              </div>
              <span className={cn('text-lg font-black', mySubtotal > 0 ? 'text-[#C84B31]' : 'text-[#99A1AF]')}>
                {formatPrice(mySubtotal)}
              </span>
            </div>
          )}
        </div>

        {/* Mode de paiement */}
        <div>
          <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-2 px-1">
            {label('Mode de paiement', 'طريقة الدفع', 'Payment method')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {([
              { id: 'cash' as const, emoji: '💵', fr: 'Espèces', ar: 'نقداً', en: 'Cash', sub: { fr: 'Le serveur encaisse', ar: 'سيأتي النادل', en: 'Waiter collects' } },
              { id: 'card' as const, emoji: '💳', fr: 'Carte', ar: 'بطاقة', en: 'Card', sub: { fr: 'Paiement direct', ar: 'دفع مباشر', en: 'Pay directly' } },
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
                  {lang === 'fr' ? opt.sub.fr : lang === 'ar' ? opt.sub.ar : opt.sub.en}
                </p>
              </button>
            ))}
          </div>

        </div>

        {/* Pourboire */}
        {method && (
          <div>
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-2 px-1">
              {tr.tip}
            </p>
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => { setTipFixed(null); setCustomTipActive(false); setCustomTip('') }}
                className={cn(
                  'py-3 rounded-xl text-xs font-bold transition-all',
                  tipFixed === null && !customTipActive ? 'bg-[#111828] text-white' : 'bg-white text-[#99A1AF] shadow-sm'
                )}
              >
                {tr.tipNone}
              </button>
              {[5, 10, 20].map((mad) => (
                <button
                  key={mad}
                  onClick={() => handleTip(mad)}
                  className={cn(
                    'py-3 rounded-xl text-xs font-bold transition-all',
                    tipFixed === mad && !customTipActive ? 'bg-[#111828] text-white' : 'bg-white text-[#99A1AF] shadow-sm'
                  )}
                >
                  {mad} MAD
                </button>
              ))}
            </div>
            <button
              onClick={handleCustomTipActivate}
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
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={customTip}
                  onChange={(e) => {
                    const raw = e.target.value.replace('-', '')
                    setCustomTip(raw)
                  }}
                  placeholder="0"
                  className="w-full px-4 py-3 pr-16 rounded-xl text-sm text-[#111828] border border-[#99A1AF]/20 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
                  dir="ltr"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#99A1AF]">MAD</span>
              </div>
            )}
          </div>
        )}

        {/* ── CTA en bas du scroll ── */}
        {method && (
          <div className="mt-2">
            {/* Récap total */}
            <div className={cn(
              'bg-white rounded-2xl px-5 py-4 mb-3 flex items-center justify-between shadow-[0_2px_12px_rgba(17,24,40,0.06)]',
              lang === 'ar' && 'flex-row-reverse'
            )}>
              <div className="flex flex-col gap-0.5">
                {activeTip > 0 && (
                  <span className="text-[10px] text-[#99A1AF]">
                    {label('Dont pourboire', 'منه إكرامية', 'incl. tip')} {formatPrice(activeTip)}
                  </span>
                )}
                <span className="text-sm font-semibold text-[#99A1AF]">{tr.grandTotal}</span>
              </div>
              <span className="text-2xl font-black text-[#111828]">{formatPrice(grandTotal)}</span>
            </div>

            {/* Bouton payer */}
            <button
              onClick={handlePay}
              disabled={loading || !canPay}
              className={cn(
                'w-full py-4 rounded-2xl font-bold text-base shadow-xl active:scale-[0.98] transition-all',
                'flex items-center justify-center gap-2',
                method === 'card' ? 'bg-[#C84B31] text-white shadow-[#C84B31]/30' : 'bg-[#111828] text-white',
                (!canPay || loading) && 'opacity-40'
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

            {/* Mention légale */}
            <p className={cn(
              'mt-3 text-[10px] italic text-[#99A1AF]/60 leading-relaxed',
              lang === 'ar' ? 'text-right' : 'text-center'
            )}>
              {lang === 'ar'
                ? 'باستخدام Tableat، فإنك توافق على شروط الاستخدام وسياسة الخصوصية. يتم جمع بياناتك لصالح المطعم ومشاركتها معه.'
                : lang === 'en'
                ? 'By using Tableat, you agree to our Terms of Use and Privacy Policy. Your information is collected on behalf of the restaurant and will be shared with it.'
                : 'En utilisant Tableat, vous acceptez nos Conditions d\'Utilisation ainsi que le traitement de vos données personnelles conformément à notre politique de confidentialité. Vos informations sont collectées pour le compte du restaurant et seront partagées avec celui-ci.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
