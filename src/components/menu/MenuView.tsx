'use client'
import { useState, useEffect } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'

export type MenuDish = {
  id: string
  name: string
  description: string
  price: number
  photoUrl: string | null
  tags: ('vege' | 'spicy')[]
  isNew: boolean
  available: boolean
}

export type MenuCategory = {
  id: string
  name: string
  emoji: string
  dishes: MenuDish[]
}

export type CartItem = {
  dish: MenuDish
  qty: number
  note: string
}

const GRADIENTS = [
  'from-amber-800 to-orange-600',
  'from-red-900 to-red-700',
  'from-emerald-800 to-green-600',
  'from-stone-700 to-amber-700',
  'from-orange-800 to-amber-600',
  'from-teal-800 to-emerald-600',
]

function dishEmoji(dish: MenuDish) {
  const n = dish.name.toLowerCase()
  if (dish.tags.includes('vege')) return '🥗'
  if (n.includes('couscous')) return '🥘'
  if (n.includes('tajine')) return '🫕'
  if (n.includes('pastilla') || n.includes('briou')) return '🥐'
  if (n.includes('thé') || n.includes('tea')) return '🫖'
  if (n.includes('jus') || n.includes('juice') || n.includes('orange')) return '🥤'
  if (n.includes('eau') || n.includes('water')) return '💧'
  if (n.includes('harira') || n.includes('chorba')) return '🍲'
  if (n.includes('dessert') || n.includes('corne') || n.includes('cheb')) return '🍬'
  return '🍽️'
}

// ── Description modal ─────────────────────────────────────────────────────
function DescriptionModal({ dish, lang, onClose }: { dish: MenuDish; lang: Lang; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-t-3xl w-full max-w-md px-6 pt-4 pb-10"
        style={{ animation: 'slideUp 0.25s cubic-bezier(0.32,0.72,0,1)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="w-10 h-1 bg-[#E5E7EB] rounded-full mx-auto mb-5" />

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-5 w-8 h-8 rounded-full bg-[#F7F8FA] flex items-center justify-center text-[#99A1AF] hover:text-[#111828] transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Photo */}
        {dish.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dish.photoUrl} alt={dish.name} className="w-full h-48 object-cover rounded-2xl mb-4" />
        ) : (
          <div className={cn('w-full h-36 rounded-2xl flex items-center justify-center bg-gradient-to-br mb-4', GRADIENTS[dish.name.charCodeAt(0) % GRADIENTS.length])}>
            <span className="text-5xl opacity-70">{dishEmoji(dish)}</span>
          </div>
        )}

        {/* Tags */}
        <div className="flex gap-1.5 flex-wrap mb-3">
          {dish.isNew && (
            <span className="text-[10px] font-bold bg-[#C84B31] text-white px-2 py-0.5 rounded-full">
              {lang === 'fr' ? 'Nouveau' : lang === 'ar' ? 'جديد' : 'New'}
            </span>
          )}
          {dish.tags.includes('vege') && (
            <span className="text-[10px] font-semibold bg-green-50 text-green-700 px-2 py-0.5 rounded-full border border-green-200">
              🌿 {lang === 'fr' ? 'Végétarien' : lang === 'ar' ? 'نباتي' : 'Vegetarian'}
            </span>
          )}
          {dish.tags.includes('spicy') && (
            <span className="text-[10px] font-semibold bg-red-50 text-red-700 px-2 py-0.5 rounded-full border border-red-200">
              🔥 {lang === 'fr' ? 'Épicé' : lang === 'ar' ? 'حار' : 'Spicy'}
            </span>
          )}
        </div>

        <h3 className={cn('text-xl font-bold text-[#111828] mb-2', lang === 'ar' && 'text-right')}>{dish.name}</h3>
        <p className={cn('text-sm text-[#99A1AF] leading-relaxed', lang === 'ar' && 'text-right')}>{dish.description}</p>
        <p className="text-2xl font-black text-[#C84B31] mt-4">{formatPrice(dish.price)}</p>
      </div>
    </div>
  )
}

// ── Dish Card ──────────────────────────────────────────────────────────────
function DishCard({
  dish, cartItem, lang,
  onAdd, onIncrease, onDecrease,
}: {
  dish: MenuDish
  cartItem?: CartItem
  lang: Lang
  onAdd: () => void
  onIncrease: () => void
  onDecrease: () => void
}) {
  const qty = cartItem?.qty ?? 0
  const [descOpen, setDescOpen] = useState(false)
  const [bounce, setBounce] = useState<'up' | 'down' | null>(null)
  const gradientIdx = dish.name.charCodeAt(0) % GRADIENTS.length

  const handleAdd = () => {
    setBounce('up')
    setTimeout(() => setBounce(null), 300)
    onAdd()
  }
  const handleIncrease = () => {
    setBounce('up')
    setTimeout(() => setBounce(null), 300)
    onIncrease()
  }
  const handleDecrease = () => {
    setBounce('down')
    setTimeout(() => setBounce(null), 300)
    onDecrease()
  }

  return (
    <>
      <div className={cn(
        'bg-white rounded-2xl shadow-[0_2px_16px_rgba(17,24,40,0.07)] overflow-hidden',
        'flex items-center transition-all duration-200',
        qty > 0 && 'ring-2 ring-[#C84B31]/20 shadow-[0_4px_20px_rgba(200,75,49,0.1)]'
      )}>

        {/* Photo carrée — à gauche */}
        <div className="w-[100px] h-[100px] flex-shrink-0 relative m-3 rounded-xl overflow-hidden">
          {dish.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={dish.photoUrl} alt={dish.name} className="w-full h-full object-cover" />
          ) : (
            <div className={cn('w-full h-full bg-gradient-to-br flex items-center justify-center', GRADIENTS[gradientIdx])}>
              <span className="text-3xl opacity-70">{dishEmoji(dish)}</span>
            </div>
          )}

          {/* Épuisé overlay */}
          {!dish.available && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-white font-black text-xs tracking-widest uppercase">
                {lang === 'fr' ? 'Épuisé' : lang === 'ar' ? 'نفذ' : 'Sold out'}
              </span>
            </div>
          )}

          {/* Qty badge */}
          {qty > 0 && (
            <div className={cn(
              'absolute top-1.5 right-1.5 w-5 h-5 bg-[#C84B31] rounded-full flex items-center justify-center shadow-lg transition-all duration-200',
              bounce === 'up' && 'scale-125',
              bounce === 'down' && 'scale-75'
            )}>
              <span className="text-white text-[10px] font-black">{qty}</span>
            </div>
          )}
        </div>

        {/* Infos — droite */}
        <div className={cn(
          'flex-1 pr-4 py-3 flex flex-col justify-between h-[100px] min-w-0 transition-opacity duration-200',
          !dish.available && 'opacity-50'
        )}>
          <div>
            {/* Badges */}
            <div className={cn('flex items-center gap-1 flex-wrap mb-1', lang === 'ar' && 'flex-row-reverse')}>
              {dish.isNew && (
                <span className="text-[9px] font-bold bg-[#C84B31] text-white px-1.5 py-0.5 rounded-full leading-none">
                  {lang === 'fr' ? 'Nouveau' : lang === 'ar' ? 'جديد' : 'New'}
                </span>
              )}
              {dish.tags.includes('vege') && <span className="text-[10px]">🌿</span>}
              {dish.tags.includes('spicy') && <span className="text-[10px]">🔥</span>}
            </div>

            <h3 className={cn('text-sm font-bold text-[#111828] leading-snug line-clamp-2', lang === 'ar' && 'text-right')}>
              {dish.name}
            </h3>

            {/* Plus de détails */}
            {dish.description && (
              <button
                onClick={() => setDescOpen(true)}
                className={cn(
                  'text-[10px] text-[#C84B31] font-semibold mt-0.5 flex items-center gap-0.5 hover:underline',
                  lang === 'ar' && 'flex-row-reverse'
                )}
              >
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {lang === 'fr' ? 'Plus de détails' : lang === 'ar' ? 'مزيد من التفاصيل' : 'More details'}
              </button>
            )}
          </div>

          {/* Prix + contrôles */}
          <div className={cn('flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
            <span className="text-base font-black text-[#111828]">{formatPrice(dish.price)}</span>

            {dish.available && (
              qty === 0 ? (
                <button
                  onClick={handleAdd}
                  className="w-9 h-9 flex items-center justify-center bg-[#C84B31] rounded-full text-white shadow-md shadow-[#C84B31]/25 active:scale-90 transition-all duration-100 hover:bg-[#a83a23] flex-shrink-0"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              ) : (
                <div className="flex items-center gap-1 bg-[#111828] rounded-full px-1 py-1">
                  <button onClick={handleDecrease} className="w-7 h-7 flex items-center justify-center text-white active:scale-90 transition-transform rounded-full">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
                    </svg>
                  </button>
                  <span className={cn(
                    'text-white text-sm font-black w-5 text-center transition-all duration-150',
                    bounce === 'up' && 'scale-125',
                    bounce === 'down' && 'scale-75'
                  )}>{qty}</span>
                  <button onClick={handleIncrease} className="w-7 h-7 flex items-center justify-center text-white active:scale-90 transition-transform rounded-full">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Modal description */}
      {descOpen && <DescriptionModal dish={dish} lang={lang} onClose={() => setDescOpen(false)} />}
    </>
  )
}

// ── Menu View ──────────────────────────────────────────────────────────────
export default function MenuView({
  categories, cart, lang, customerName, restaurantName, restaurantLogo,
  confirmedOrders,
  onCartChange, onOpenCart, onGoToPayment, onCallServer,
}: {
  categories: MenuCategory[]
  cart: CartItem[]
  lang: Lang
  customerName: string
  restaurantName: string
  restaurantLogo?: string | null
  confirmedOrders?: any[]
  onCartChange: (cart: CartItem[]) => void
  onOpenCart: () => void
  onGoToPayment: () => void
  onCallServer: () => void
}) {
  const tr = translations[lang]
  const [activeCat, setActiveCat] = useState(categories[0]?.id ?? '')
  const [serverCalled, setServerCalled] = useState(false)

  useEffect(() => {
    if (!serverCalled) return
    const t = setTimeout(() => setServerCalled(false), 10000)
    return () => clearTimeout(t)
  }, [serverCalled])

  const handleCallServer = () => {
    setServerCalled(true)
    onCallServer()
  }

  const totalItems = cart.reduce((s, i) => s + i.qty, 0)

  const getCartItem = (dishId: string) => cart.find((c) => c.dish.id === dishId)

  const addToCart = (dish: MenuDish) => {
    const existing = cart.find((c) => c.dish.id === dish.id)
    if (existing) {
      onCartChange(cart.map((c) => c.dish.id === dish.id ? { ...c, qty: c.qty + 1 } : c))
    } else {
      onCartChange([...cart, { dish, qty: 1, note: '' }])
    }
  }

  const increase = (dish: MenuDish) => addToCart(dish)
  const decrease = (dish: MenuDish) => {
    const existing = cart.find((c) => c.dish.id === dish.id)
    if (!existing) return
    if (existing.qty === 1) onCartChange(cart.filter((c) => c.dish.id !== dish.id))
    else onCartChange(cart.map((c) => c.dish.id === dish.id ? { ...c, qty: c.qty - 1 } : c))
  }

  const activeDishes = categories.find((c) => c.id === activeCat)?.dishes ?? []

  // Order status banner — affiche uniquement pour pending / preparing / ready
  // (pas pour 'delivered' : le plat est à table, le bouton "Payer" prend le relais)
  const STATUS_INFO: Record<string, { emoji: string; fr: string; ar: string; en: string; color: string }> = {
    pending:   { emoji: '⏳', fr: 'En attente de validation…', ar: 'بانتظار التأكيد…', en: 'Waiting for confirmation…', color: 'bg-amber-500/10 border-amber-400/30 text-amber-700' },
    confirmed: { emoji: '✅', fr: 'Commande confirmée !',    ar: 'تم تأكيد الطلب !', en: 'Order confirmed!',          color: 'bg-blue-500/10 border-blue-400/30 text-blue-700' },
    preparing: { emoji: '👨‍🍳', fr: 'En préparation…',  ar: 'جاري التحضير…',   en: 'Preparing…',      color: 'bg-amber-500/10 border-amber-400/30 text-amber-700' },
    ready:     { emoji: '🍽️', fr: 'Prêt à servir !',   ar: 'جاهز للتقديم !',  en: 'Ready to serve!', color: 'bg-green-500/10 border-green-400/30 text-green-700' },
    // 'delivered' est intentionnellement absent : on ne montre pas le banner
  }

  // On cherche le statut actif le plus "visible" (pending → ready, pas delivered)
  const STATUS_PRIORITY = ['pending', 'confirmed', 'preparing', 'ready']
  const activeStatuses = confirmedOrders
    ? (confirmedOrders as any[]).map((o) => o.status ?? o.order_status)
    : []
  const latestStatus = STATUS_PRIORITY.slice().reverse().find((s) => activeStatuses.includes(s)) ?? null
  const bannerInfo = latestStatus ? (STATUS_INFO[latestStatus] ?? null) : null

  // Y a-t-il une commande livrée et non payée (items encore unpaid) ? → banner "À régler"
  // On vérifie les items réels, pas seulement payment_status (qui peut rester
  // 'pending' pendant que la cuisine prépare un plat pré-payé par carte).
  const hasDeliveredUnpaid = (confirmedOrders ?? []).some(
    (o: any) =>
      o.status === 'delivered' &&
      o.payment_status === 'pending' &&
      (o.order_items ?? []).some((i: any) => !i.is_paid)
  )

  // Tous les items de toutes les commandes actives sont-ils déjà payés
  // (par quelqu'un d'autre à la même table) ?
  const allItemsPaidByOther =
    (confirmedOrders ?? []).length > 0 &&
    (confirmedOrders ?? []).every(
      (o: any) =>
        (o.order_items ?? []).length > 0 &&
        (o.order_items ?? []).every((i: any) => i.is_paid === true)
    )
  // Nom du payeur (depuis paid_by sur les items, uniquement pour carte)
  const paidByName = allItemsPaidByOther
    ? ((confirmedOrders ?? [])
        .flatMap((o: any) => (o.order_items ?? []).map((i: any) => i.paid_by as string | null))
        .find((n) => !!n) ?? null)
    : null

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">

      {/* ── Header sticky ── */}
      <div
        className="bg-[#111828] px-4 sticky top-0 z-20 shadow-lg w-full"
        style={{ paddingTop: 'max(3rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center justify-between mb-4 gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[#99A1AF] text-xs truncate">
              {lang === 'fr' ? `Bonjour, ${customerName} 👋` : lang === 'ar' ? `مرحباً ${customerName} 👋` : `Hi, ${customerName} 👋`}
            </p>
            <h1 className="text-white text-base font-bold truncate">{restaurantName}</h1>
          </div>

          {/* Call server */}
          <button
            onClick={handleCallServer}
            className={cn(
              'flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all duration-500 active:scale-95 text-xs font-semibold',
              serverCalled
                ? 'bg-green-500 border border-green-400 text-white shadow-lg shadow-green-500/30'
                : 'bg-white/10 hover:bg-white/15 border border-white/10 text-white'
            )}
          >
            {serverCalled ? (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                <span className="whitespace-nowrap">
                  {lang === 'fr' ? 'Serveur appelé !' : lang === 'ar' ? 'تم الاستدعاء !' : 'Waiter called!'}
                </span>
                <span className="relative flex w-1.5 h-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white/60" />
                  <span className="relative inline-flex rounded-full w-1.5 h-1.5 bg-white" />
                </span>
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {tr.callServer}
              </>
            )}
          </button>
        </div>

        {/* Category tabs — bande rouge distincte */}
        <div className="-mx-4 px-4 py-3 mt-4 bg-[#C84B31]">
          <div className="flex gap-2 overflow-x-auto scrollbar-none -mx-1 px-1 items-center">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCat(cat.id)}
                className={cn(
                  'flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 flex-shrink-0',
                  activeCat === cat.id
                    ? 'bg-white text-[#C84B31] shadow-sm'
                    : 'bg-white/20 text-white hover:bg-white/30'
                )}
              >
                <span>{cat.emoji}</span>
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Bannière suivi commande ── */}
      {bannerInfo && (
        <div className={cn(
          'mx-4 mt-3 px-4 py-3 rounded-2xl border flex items-center gap-3',
          bannerInfo.color
        )}>
          <span className="text-xl flex-shrink-0">{bannerInfo.emoji}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold">
              {lang === 'fr' ? bannerInfo.fr : lang === 'ar' ? bannerInfo.ar : bannerInfo.en}
            </p>
            <p className="text-xs opacity-70 mt-0.5">
              {latestStatus === 'pending'
                ? (lang === 'fr' ? 'Le restaurant valide votre commande…'
                  : lang === 'ar' ? 'المطعم يؤكد طلبك…'
                  : 'The restaurant is confirming your order…')
                : (lang === 'fr' ? 'Votre commande est en cours…'
                  : lang === 'ar' ? 'طلبك قيد المعالجة…'
                  : 'Your order is being processed…')}
            </p>
          </div>
          {/* Indicateur animé */}
          <div className="flex gap-1 flex-shrink-0">
            {[0, 1, 2].map((i) => (
              <div key={i}
                className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Bannière "Régalé !" (quelqu'un d'autre a payé pour nous) ── */}
      {allItemsPaidByOther && (
        <div className="mx-4 mt-3 px-4 py-3.5 rounded-2xl border-2 border-green-400 bg-green-50 flex items-center gap-3">
          <span className="text-2xl flex-shrink-0">🎉</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-green-700">
              {lang === 'fr' ? 'Addition réglée !'
                : lang === 'ar' ? 'تم دفع الحساب !'
                : 'Bill settled!'}
            </p>
            <p className="text-xs text-green-600 mt-0.5">
              {paidByName
                ? (lang === 'fr' ? `Merci à ${paidByName} qui a tout réglé ! 🙏`
                  : lang === 'ar' ? `شكراً لـ ${paidByName} الذي دفع الكل ! 🙏`
                  : `Thanks to ${paidByName} who paid for everyone! 🙏`)
                : (lang === 'fr' ? "L'addition a été réglée. Bon appétit !"
                  : lang === 'ar' ? 'تم تسديد الفاتورة. شهية طيبة!'
                  : 'The bill has been settled. Enjoy your meal!')}
            </p>
          </div>
        </div>
      )}

      {/* ── Bannière "À régler" (plat livré, pas encore payé) ── */}
      {hasDeliveredUnpaid && (
        <button
          onClick={onGoToPayment}
          className="mx-4 mt-3 px-4 py-3.5 rounded-2xl border-2 border-[#C84B31] bg-[#C84B31]/5 flex items-center gap-3 w-auto active:scale-[0.98] transition-transform hover:bg-[#C84B31]/10"
        >
          <span className="text-2xl flex-shrink-0">💳</span>
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm font-bold text-[#C84B31]">
              {lang === 'fr' ? 'Prêt à payer ?'
                : lang === 'ar' ? 'جاهز للدفع ؟'
                : 'Ready to pay?'}
            </p>
            <p className="text-xs text-[#C84B31]/80 mt-0.5">
              {lang === 'fr' ? 'Cliquez pour régler votre addition'
                : lang === 'ar' ? 'اضغط لدفع الفاتورة'
                : 'Tap to settle your bill'}
            </p>
          </div>
          <svg className="w-5 h-5 text-[#C84B31] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={lang === 'ar' ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'} />
          </svg>
        </button>
      )}

      {/* ── Dishes list ── */}
      <div className="flex-1 px-4 py-4 flex flex-col gap-3 pb-36">
        {activeDishes.map((dish) => (
          <DishCard
            key={dish.id}
            dish={dish}
            cartItem={getCartItem(dish.id)}
            lang={lang}
            onAdd={() => addToCart(dish)}
            onIncrease={() => increase(dish)}
            onDecrease={() => decrease(dish)}
          />
        ))}

        {/* App hint */}
        <div className="mt-1 rounded-2xl bg-white border border-[#F0F1F3] px-4 py-3 flex items-start gap-3">
          <span className="text-lg flex-shrink-0">💡</span>
          <p className={cn('text-xs text-[#99A1AF] leading-relaxed', lang === 'ar' && 'text-right')}>
            {lang === 'fr'
              ? 'Ajoutez des plats quand vous voulez · Appelez votre serveur si besoin · Payez carte ou cash depuis l\'appli une fois commandé'
              : lang === 'ar'
              ? 'أضف أطباقاً في أي وقت · استدعِ النادل إن احتجت · ادفع بطاقة أو نقداً من التطبيق بعد طلبك'
              : 'Add dishes anytime · Call your waiter if needed · Pay by card or cash from the app after ordering'}
          </p>
        </div>
      </div>

      {/* ── Bottom bar ── */}
      {(totalItems > 0 || (confirmedOrders && confirmedOrders.length > 0)) && (
        <div className="fixed bottom-0 inset-x-0 px-4 pb-6 pt-2 max-w-md mx-auto">
          <div className="flex gap-2">
            {/* Cart */}
            {totalItems > 0 && (
              <button
                onClick={onOpenCart}
                className="flex-1 bg-[#111828] text-white py-4 rounded-2xl font-bold text-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2 shadow-lg"
              >
                <div className="w-6 h-6 bg-white/15 rounded-full flex items-center justify-center text-xs font-black">
                  {totalItems}
                </div>
                <span>{lang === 'fr' ? 'Mon panier' : lang === 'ar' ? 'سلتي' : 'My cart'}</span>
              </button>
            )}

            {/* Pay button — caché si tout est déjà payé par quelqu'un d'autre */}
            {confirmedOrders && confirmedOrders.length > 0 && !allItemsPaidByOther && (
              <button
                onClick={onGoToPayment}
                className="flex-1 bg-[#C84B31] text-white py-4 rounded-2xl font-bold text-sm active:scale-[0.98] transition-all shadow-xl shadow-[#C84B31]/30 flex items-center justify-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                {lang === 'fr' ? 'Payer l\'addition' : lang === 'ar' ? 'ادفع' : 'Pay the bill'}
              </button>
            )}
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
