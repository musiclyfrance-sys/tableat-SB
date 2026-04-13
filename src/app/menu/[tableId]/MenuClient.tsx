'use client'
import { useState, useCallback, useEffect } from 'react'
import type { Lang } from '@/lib/menuTranslations'
import type { MenuCategory, CartItem } from '@/components/menu/MenuView'
import WelcomeScreen from '@/components/menu/WelcomeScreen'
import IdentifyForm from '@/components/menu/IdentifyForm'
import MenuView from '@/components/menu/MenuView'
import CartSheet from '@/components/menu/CartSheet'
import PaymentView from '@/components/menu/PaymentView'
import ConfirmationView from '@/components/menu/ConfirmationView'

type Step = 'welcome' | 'identify' | 'menu' | 'payment' | 'confirmation'
type OrderStatus = 'pending' | 'preparing' | 'ready'

// Clé localStorage pour la session (par table)
const sessionKey = (tableId: string) => `tableat_session_${tableId}`

type Session = {
  customerName: string
  customerEmail: string
  lang: Lang
  confirmedCart: CartItem[]
  orderStatus: OrderStatus | null
  hasUnpaidOrder: boolean
}

// ── Overlay animé "Commande envoyée" ─────────────────────────────────────────
function OrderSentOverlay({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), 50)
    const t2 = setTimeout(() => { setVisible(false); setTimeout(onDone, 350) }, 2600)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [onDone])
  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#111828]/92 backdrop-blur-sm transition-opacity duration-350 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      <div className={`flex flex-col items-center gap-4 transition-all duration-500 ${visible ? 'scale-100 translate-y-0' : 'scale-75 translate-y-10'}`}>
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
            <div key={i} className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function MenuClient({
  tableId, restaurantName, categories,
}: {
  tableId: string
  restaurantName: string
  categories: MenuCategory[]
}) {
  const [step, setStep] = useState<Step>('welcome')
  const [lang, setLang] = useState<Lang>('fr')
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [showOrderSent, setShowOrderSent] = useState(false)
  const [orderStatus, setOrderStatus] = useState<OrderStatus | null>(null)
  const [confirmedCart, setConfirmedCart] = useState<CartItem[]>([])
  const [paidMethod, setPaidMethod] = useState<'cash' | 'card'>('cash')
  const [paidTip, setPaidTip] = useState(0)

  // ── Paramètres restaurant (localStorage) ─────────────────────────────────
  const [restaurantNameLocal, setRestaurantNameLocal] = useState<string | null>(null)
  const [restaurantLogo, setRestaurantLogo] = useState<string | null>(null)
  const [restaurantDescription, setRestaurantDescription] = useState<string>('')
  const [gmbUrl, setGmbUrl] = useState<string | null>(null)
  const [bgConfig, setBgConfig] = useState<{ type: 'color' | 'image'; value: string } | null>(null)
  const [social, setSocial] = useState<{ instagram?: string; facebook?: string; linkedin?: string }>({})

  // ── Chargement settings + session ────────────────────────────────────────
  useEffect(() => {
    // Settings restaurant
    const name = localStorage.getItem('tableat_restaurant_name')
    if (name) setRestaurantNameLocal(name)

    const logo = localStorage.getItem('tableat_restaurant_logo')
    if (logo) setRestaurantLogo(logo)

    const desc = localStorage.getItem('tableat_restaurant_description')
    if (desc) setRestaurantDescription(desc)

    const gmb = localStorage.getItem('tableat_gmb_url')
    if (gmb) setGmbUrl(gmb)

    const bgType = localStorage.getItem('tableat_bg_type') as 'color' | 'image' | null
    const bgValue = localStorage.getItem('tableat_bg_value')
    if (bgType && bgValue) setBgConfig({ type: bgType, value: bgValue })

    setSocial({
      instagram: localStorage.getItem('tableat_social_instagram') || undefined,
      facebook: localStorage.getItem('tableat_social_facebook') || undefined,
      linkedin: localStorage.getItem('tableat_social_linkedin') || undefined,
    })

    // Session client persistante
    try {
      const raw = localStorage.getItem(sessionKey(tableId))
      if (raw) {
        const session: Session = JSON.parse(raw)
        if (session.hasUnpaidOrder) {
          setCustomerName(session.customerName)
          setCustomerEmail(session.customerEmail)
          setLang(session.lang)
          setConfirmedCart(session.confirmedCart)
          setOrderStatus(session.orderStatus)
          // On reste à 'welcome' — le bouton "Payer l'addition" sera actif
        }
      }
    } catch { /* session corrompue, on ignore */ }
  }, [tableId])

  // ── Sauvegarde session ────────────────────────────────────────────────────
  const saveSession = useCallback((updates: Partial<Session>) => {
    try {
      const raw = localStorage.getItem(sessionKey(tableId))
      const current: Partial<Session> = raw ? JSON.parse(raw) : {}
      localStorage.setItem(sessionKey(tableId), JSON.stringify({ ...current, ...updates }))
    } catch { /* ignore */ }
  }, [tableId])

  const clearSession = useCallback(() => {
    localStorage.removeItem(sessionKey(tableId))
  }, [tableId])

  const hasUnpaidSession = (() => {
    try {
      const raw = localStorage.getItem(sessionKey(tableId))
      if (!raw) return false
      return (JSON.parse(raw) as Session).hasUnpaidOrder === true
    } catch { return false }
  })()

  // ── Simulation progression cuisine (mock) ────────────────────────────────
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

  // ── Cart helpers ──────────────────────────────────────────────────────────
  const increaseItem = useCallback((dishId: string) =>
    setCart((prev) => prev.map((c) => c.dish.id === dishId ? { ...c, qty: c.qty + 1 } : c)), [])

  const decreaseItem = useCallback((dishId: string) =>
    setCart((prev) => {
      const item = prev.find((c) => c.dish.id === dishId)
      if (!item) return prev
      return item.qty === 1 ? prev.filter((c) => c.dish.id !== dishId)
        : prev.map((c) => c.dish.id === dishId ? { ...c, qty: c.qty - 1 } : c)
    }), [])

  const changeNote = useCallback((dishId: string, note: string) =>
    setCart((prev) => prev.map((c) => c.dish.id === dishId ? { ...c, note } : c)), [])

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleIdentify = async (name: string, email: string) => {
    setCustomerName(name)
    setCustomerEmail(email)
    saveSession({ customerName: name, customerEmail: email, lang, confirmedCart: [], orderStatus: null, hasUnpaidOrder: false })
    setStep('menu')
  }

  const handleSendOrder = () => {
    setConfirmedCart((prev) => {
      const merged = [...prev]
      cart.forEach((item) => {
        const existing = merged.find((c) => c.dish.id === item.dish.id)
        if (existing) existing.qty += item.qty
        else merged.push({ ...item })
      })
      const next = merged
      saveSession({ confirmedCart: next, orderStatus: 'pending', hasUnpaidOrder: true })
      return next
    })
    setCart([])
    setCartOpen(false)
    setShowOrderSent(true)
  }

  const handleOrderSentDone = () => {
    setShowOrderSent(false)
    setOrderStatus('pending')
  }

  const handleCallServer = () => { /* TODO: Supabase insert alert */ }

  const handlePay = () => setStep('payment')

  const handleConfirm = (method: 'cash' | 'card', tip: number) => {
    setPaidMethod(method)
    setPaidTip(tip)
    clearSession()
    setStep('confirmation')
  }

  const handleReorder = () => {
    setCart([])
    setConfirmedCart([])
    setOrderStatus(null)
    saveSession({ confirmedCart: [], orderStatus: null, hasUnpaidOrder: false })
    setStep('menu')
  }

  const handleGoToPay = () => {
    // Reprendre la session existante → aller directement au paiement
    setStep('payment')
  }

  // ── Render ────────────────────────────────────────────────────────────────

  if (step === 'welcome') {
    return (
      <div className="w-full min-h-[100dvh]">
        <WelcomeScreen
          restaurantName={restaurantNameLocal || restaurantName}
          restaurantLogo={restaurantLogo}
          restaurantDescription={restaurantDescription}
          background={bgConfig}
          social={social}
          hasUnpaidSession={hasUnpaidSession}
          lang={lang}
          onLangChange={setLang}
          onStartOrder={() => {
            if (customerName) {
              setStep('menu')
            } else {
              setStep('identify')
            }
          }}
          onGoToPay={handleGoToPay}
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
          onBack={() => setStep(customerName ? 'menu' : 'welcome')}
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
