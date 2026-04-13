'use client'
import { useState, useCallback, useEffect } from 'react'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import type { MenuCategory, CartItem } from '@/components/menu/MenuView'
import LanguagePicker from '@/components/menu/LanguagePicker'
import IdentifyForm from '@/components/menu/IdentifyForm'
import MenuView from '@/components/menu/MenuView'
import CartSheet from '@/components/menu/CartSheet'
import PaymentView from '@/components/menu/PaymentView'
import ConfirmationView from '@/components/menu/ConfirmationView'

type Step = 'language' | 'identify' | 'menu' | 'payment' | 'confirmation'
type OrderStatus = 'pending' | 'preparing' | 'ready'

const ORDER_STEPS: { status: OrderStatus; fr: string; ar: string; en: string; emoji: string }[] = [
  { status: 'pending',   fr: 'Commande reçue',     ar: 'تم استلام الطلب',   en: 'Order received',   emoji: '✅' },
  { status: 'preparing', fr: 'En préparation…',    ar: 'جاري التحضير…',    en: 'Preparing…',       emoji: '👨‍🍳' },
  { status: 'ready',     fr: 'Prêt à servir !',    ar: 'جاهز للتقديم !',  en: 'Ready to serve!',  emoji: '🍽️' },
]

// ── Overlay "Commande envoyée" ─────────────────────────────────────────────
function OrderSentOverlay({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), 50)
    const t2 = setTimeout(() => {
      setVisible(false)
      setTimeout(onDone, 400)
    }, 2800)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [onDone])

  return (
    <div className={cn(
      'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#111828]/90 backdrop-blur-sm transition-all duration-400',
      visible ? 'opacity-100' : 'opacity-0'
    )}>
      <div className={cn(
        'flex flex-col items-center gap-4 transition-all duration-500',
        visible ? 'scale-100 translate-y-0' : 'scale-75 translate-y-8'
      )}>
        <div className="w-20 h-20 bg-[#C84B31] rounded-full flex items-center justify-center shadow-2xl shadow-[#C84B31]/40">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div className="text-center">
          <h2 className="text-white text-2xl font-bold">
            {lang === 'fr' ? 'Commande envoyée !' : lang === 'ar' ? 'تم إرسال الطلب !' : 'Order sent!'}
          </h2>
          <p className="text-white/60 text-sm mt-1">
            {lang === 'fr' ? 'La cuisine s\'en occupe 🍳' : lang === 'ar' ? 'المطبخ يعمل على طلبك 🍳' : 'The kitchen is on it 🍳'}
          </p>
        </div>
        {/* Dots loader */}
        <div className="flex gap-1.5 mt-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 bg-white/40 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Bannière statut commande ───────────────────────────────────────────────
function OrderStatusBanner({ status, lang }: { status: OrderStatus; lang: Lang }) {
  const step = ORDER_STEPS.find((s) => s.status === status) ?? ORDER_STEPS[0]
  const stepIdx = ORDER_STEPS.findIndex((s) => s.status === status)

  return (
    <div className="mx-4 mt-3 mb-0">
      <div className={cn(
        'rounded-2xl border px-4 py-3',
        status === 'ready'
          ? 'bg-green-500/10 border-green-400/30'
          : 'bg-white/10 border-white/10 bg-[#111828]'
      )}>
        <div className="flex items-center gap-3">
          <span className="text-2xl">{step.emoji}</span>
          <div className="flex-1">
            <p className={cn('text-sm font-bold', status === 'ready' ? 'text-green-700' : 'text-white')}>
              {lang === 'fr' ? step.fr : lang === 'ar' ? step.ar : step.en}
            </p>
            {/* Progress dots */}
            <div className="flex gap-1.5 mt-1.5">
              {ORDER_STEPS.map((s, i) => (
                <div
                  key={s.status}
                  className={cn(
                    'h-1 rounded-full transition-all duration-500',
                    i <= stepIdx
                      ? status === 'ready' ? 'bg-green-500' : 'bg-[#C84B31]'
                      : 'bg-white/20',
                    i <= stepIdx ? 'flex-1' : 'w-4'
                  )}
                />
              ))}
            </div>
          </div>
          {status === 'preparing' && (
            <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin flex-shrink-0" />
          )}
          {status === 'ready' && (
            <svg className="w-6 h-6 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function MenuClient({
  restaurantName,
  categories,
}: {
  restaurantName: string
  categories: MenuCategory[]
}) {
  const [step, setStep] = useState<Step>('language')
  const [lang, setLang] = useState<Lang>('fr')
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [showOrderSent, setShowOrderSent] = useState(false)
  const [orderStatus, setOrderStatus] = useState<OrderStatus | null>(null)
  const [paidMethod, setPaidMethod] = useState<'cash' | 'card'>('cash')
  const [paidTip, setPaidTip] = useState(0)
  const [confirmedCart, setConfirmedCart] = useState<CartItem[]>([])

  // Simulate kitchen status progression (mock)
  useEffect(() => {
    if (!orderStatus) return
    if (orderStatus === 'pending') {
      const t = setTimeout(() => setOrderStatus('preparing'), 8000)
      return () => clearTimeout(t)
    }
    if (orderStatus === 'preparing') {
      const t = setTimeout(() => setOrderStatus('ready'), 20000)
      return () => clearTimeout(t)
    }
  }, [orderStatus])

  // ── Cart helpers ──
  const increaseItem = useCallback((dishId: string) => {
    setCart((prev) => prev.map((c) => c.dish.id === dishId ? { ...c, qty: c.qty + 1 } : c))
  }, [])

  const decreaseItem = useCallback((dishId: string) => {
    setCart((prev) => {
      const item = prev.find((c) => c.dish.id === dishId)
      if (!item) return prev
      if (item.qty === 1) return prev.filter((c) => c.dish.id !== dishId)
      return prev.map((c) => c.dish.id === dishId ? { ...c, qty: c.qty - 1 } : c)
    })
  }, [])

  const changeNote = useCallback((dishId: string, note: string) => {
    setCart((prev) => prev.map((c) => c.dish.id === dishId ? { ...c, note } : c))
  }, [])

  // ── Identify ──
  const handleIdentify = async (name: string, email: string) => {
    setCustomerName(name)
    setCustomerEmail(email)
    setStep('menu')
  }

  // ── Send order to kitchen ──
  const handleSendOrder = () => {
    setConfirmedCart([...cart])
    setCart([])
    setCartOpen(false)
    setShowOrderSent(true)
  }

  const handleOrderSentDone = () => {
    setShowOrderSent(false)
    setOrderStatus('pending')
  }

  // ── Call server ──
  const handleCallServer = () => {
    // TODO: Supabase insert
  }

  // ── Go to payment ──
  const handlePay = () => {
    setStep('payment')
  }

  // ── Confirm payment ──
  const handleConfirm = (method: 'cash' | 'card', tip: number) => {
    setPaidMethod(method)
    setPaidTip(tip)
    setStep('confirmation')
  }

  // ── Reorder ──
  const handleReorder = () => {
    setCart([])
    setConfirmedCart([])
    setOrderStatus(null)
    setStep('menu')
  }

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="max-w-md mx-auto min-h-screen relative bg-[#F7F8FA]">

      {/* Language picker */}
      {step === 'language' && (
        <LanguagePicker
          restaurantName={restaurantName}
          onSelect={(l) => { setLang(l); setStep('identify') }}
        />
      )}

      {/* Identify */}
      {step === 'identify' && (
        <IdentifyForm
          lang={lang}
          restaurantName={restaurantName}
          onSubmit={handleIdentify}
        />
      )}

      {/* Menu */}
      {step === 'menu' && (
        <>
          {/* Status banner (shown above menu when order is in kitchen) */}
          {orderStatus && (
            <div className="sticky top-0 z-10 pt-2 bg-[#F7F8FA]">
              <OrderStatusBanner status={orderStatus} lang={lang} />
            </div>
          )}

          <MenuView
            categories={categories}
            cart={cart}
            lang={lang}
            customerName={customerName}
            restaurantName={restaurantName}
            hasOrder={!!orderStatus}
            onCartChange={setCart}
            onOpenCart={() => setCartOpen(true)}
            onPay={handlePay}
            onCallServer={handleCallServer}
          />

          {/* Cart sheet */}
          {cartOpen && (
            <CartSheet
              cart={cart}
              lang={lang}
              onClose={() => setCartOpen(false)}
              onSendOrder={handleSendOrder}
              onIncrease={increaseItem}
              onDecrease={decreaseItem}
              onNoteChange={changeNote}
            />
          )}

          {/* Order sent overlay */}
          {showOrderSent && (
            <OrderSentOverlay lang={lang} onDone={handleOrderSentDone} />
          )}
        </>
      )}

      {/* Payment */}
      {step === 'payment' && (
        <PaymentView
          cart={confirmedCart.length > 0 ? confirmedCart : cart}
          lang={lang}
          customerName={customerName}
          onConfirm={handleConfirm}
        />
      )}

      {/* Confirmation */}
      {step === 'confirmation' && (
        <ConfirmationView
          cart={confirmedCart.length > 0 ? confirmedCart : cart}
          lang={lang}
          customerEmail={customerEmail}
          tipAmount={paidTip}
          method={paidMethod}
          onReorder={handleReorder}
        />
      )}
    </div>
  )
}
