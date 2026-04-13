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

// ── Overlay animé "Commande envoyée" ─────────────────────────────────────
function OrderSentOverlay({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), 50)
    const t2 = setTimeout(() => { setVisible(false); setTimeout(onDone, 350) }, 2600)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [onDone])

  return (
    <div className={cn(
      'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#111828]/92 backdrop-blur-sm transition-opacity duration-350',
      visible ? 'opacity-100' : 'opacity-0'
    )}>
      <div className={cn(
        'flex flex-col items-center gap-4 transition-all duration-500',
        visible ? 'scale-100 translate-y-0' : 'scale-75 translate-y-10'
      )}>
        <div className="w-20 h-20 bg-[#C84B31] rounded-full flex items-center justify-center shadow-2xl shadow-[#C84B31]/40">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div className="text-center px-6">
          <h2 className="text-white text-2xl font-bold">
            {lang === 'fr' ? 'Commande envoyée !' : lang === 'ar' ? 'تم إرسال الطلب !' : 'Order sent!'}
          </h2>
          <p className="text-white/60 text-sm mt-1">
            {lang === 'fr' ? 'La cuisine s\'en occupe 🍳' : lang === 'ar' ? 'المطبخ يعمل على طلبك 🍳' : 'The kitchen is on it 🍳'}
          </p>
        </div>
        <div className="flex gap-1.5 mt-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="w-2 h-2 bg-white/40 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 150}ms` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function MenuClient({
  restaurantName, categories,
}: {
  restaurantName: string
  categories: MenuCategory[]
}) {
  const [step, setStep] = useState<Step>('language')
  const [lang, setLang] = useState<Lang>('fr')
  const [restaurantLogo, setRestaurantLogo] = useState<string | null>(null)
  const [gmbUrl, setGmbUrl] = useState<string | null>(null)

  useEffect(() => {
    const logo = localStorage.getItem('tableat_restaurant_logo')
    if (logo) setRestaurantLogo(logo)
    const gmb = localStorage.getItem('tableat_gmb_url')
    if (gmb) setGmbUrl(gmb)
  }, [])
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [showOrderSent, setShowOrderSent] = useState(false)
  const [orderStatus, setOrderStatus] = useState<OrderStatus | null>(null)
  const [confirmedCart, setConfirmedCart] = useState<CartItem[]>([])
  const [paidMethod, setPaidMethod] = useState<'cash' | 'card'>('cash')
  const [paidTip, setPaidTip] = useState(0)

  // Simulate kitchen progression (mock — remplacer par Supabase Realtime)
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

  // ── Cart helpers ──────────────────────────────────────────────────────
  const increaseItem = useCallback((dishId: string) => {
    setCart((prev) => prev.map((c) => c.dish.id === dishId ? { ...c, qty: c.qty + 1 } : c))
  }, [])

  const decreaseItem = useCallback((dishId: string) => {
    setCart((prev) => {
      const item = prev.find((c) => c.dish.id === dishId)
      if (!item) return prev
      return item.qty === 1 ? prev.filter((c) => c.dish.id !== dishId) : prev.map((c) => c.dish.id === dishId ? { ...c, qty: c.qty - 1 } : c)
    })
  }, [])

  const changeNote = useCallback((dishId: string, note: string) => {
    setCart((prev) => prev.map((c) => c.dish.id === dishId ? { ...c, note } : c))
  }, [])

  // ── Handlers ─────────────────────────────────────────────────────────
  const handleIdentify = async (name: string, email: string) => {
    setCustomerName(name)
    setCustomerEmail(email)
    setStep('menu')
  }

  const handleSendOrder = () => {
    // Merge newly ordered items into confirmedCart
    setConfirmedCart((prev) => {
      const merged = [...prev]
      cart.forEach((item) => {
        const existing = merged.find((c) => c.dish.id === item.dish.id)
        if (existing) existing.qty += item.qty
        else merged.push({ ...item })
      })
      return merged
    })
    setCart([])
    setCartOpen(false)
    setShowOrderSent(true)
  }

  const handleOrderSentDone = () => {
    setShowOrderSent(false)
    setOrderStatus('pending')
  }

  const handleCallServer = () => {
    // TODO: Supabase insert alert
  }

  const handlePay = () => setStep('payment')

  const handleConfirm = (method: 'cash' | 'card', tip: number) => {
    setPaidMethod(method)
    setPaidTip(tip)
    setStep('confirmation')
  }

  const handleReorder = () => {
    setCart([])
    setConfirmedCart([])
    setOrderStatus(null)
    setStep('menu')
  }

  // ── Render ────────────────────────────────────────────────────────────

  // Language + Identify: full-screen, aucun max-w-md
  if (step === 'language') {
    return (
      <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="w-full min-h-[100dvh]">
        <LanguagePicker
          restaurantName={restaurantName}
          restaurantLogo={restaurantLogo}
          onSelect={(l) => { setLang(l); setStep('identify') }}
        />
      </div>
    )
  }

  if (step === 'identify') {
    return (
      <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="w-full min-h-[100dvh]">
        <IdentifyForm
          lang={lang}
          restaurantName={restaurantName}
          onSubmit={handleIdentify}
        />
      </div>
    )
  }

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="w-full min-h-[100dvh] relative bg-[#F7F8FA] overflow-x-hidden">

      {step === 'menu' && (
        <>
          <MenuView
            categories={categories}
            cart={cart}
            lang={lang}
            customerName={customerName}
            restaurantName={restaurantName}
            hasOrder={!!orderStatus}
            orderStatus={orderStatus}
            onCartChange={setCart}
            onOpenCart={() => setCartOpen(true)}
            onPay={handlePay}
            onCallServer={handleCallServer}
          />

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

          {showOrderSent && (
            <OrderSentOverlay lang={lang} onDone={handleOrderSentDone} />
          )}
        </>
      )}

      {step === 'payment' && (
        <PaymentView
          cart={confirmedCart.length > 0 ? confirmedCart : cart}
          lang={lang}
          customerName={customerName}
          onBack={() => setStep('menu')}
          onConfirm={handleConfirm}
        />
      )}

      {step === 'confirmation' && (
        <ConfirmationView
          cart={confirmedCart.length > 0 ? confirmedCart : cart}
          lang={lang}
          customerEmail={customerEmail}
          tipAmount={paidTip}
          method={paidMethod}
          gmbUrl={gmbUrl}
          onReorder={handleReorder}
        />
      )}
    </div>
  )
}
