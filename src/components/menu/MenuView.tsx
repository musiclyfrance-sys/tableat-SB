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

// ── Gradients par plat ─────────────────────────────────────────────────────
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
  const tr = translations[lang]
  const qty = cartItem?.qty ?? 0
  const [expanded, setExpanded] = useState(false)
  const gradientIdx = dish.name.charCodeAt(0) % GRADIENTS.length
  const isLongDesc = dish.description.length > 70

  return (
    <div className={cn(
      'bg-white rounded-2xl shadow-[0_2px_16px_rgba(17,24,40,0.07)] overflow-hidden',
      'flex gap-0 transition-all duration-200 active:scale-[0.99]',
      !dish.available && 'opacity-50',
      qty > 0 && 'ring-2 ring-[#C84B31]/20 shadow-[0_4px_24px_rgba(200,75,49,0.12)]'
    )}>
      {/* Infos plat */}
      <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
        <div>
          {/* Badges */}
          <div className={cn('flex items-center gap-1.5 mb-1.5 flex-wrap', lang === 'ar' && 'flex-row-reverse')}>
            {dish.isNew && (
              <span className="text-[10px] font-bold bg-[#C84B31] text-white px-2 py-0.5 rounded-full">
                {tr.newBadge}
              </span>
            )}
            {dish.tags.includes('vege') && (
              <span className="text-[10px] font-semibold bg-green-50 text-green-700 px-2 py-0.5 rounded-full border border-green-200">
                🌿 {lang === 'fr' ? 'Végé' : lang === 'ar' ? 'نباتي' : 'Veg'}
              </span>
            )}
            {dish.tags.includes('spicy') && (
              <span className="text-[10px] font-semibold bg-red-50 text-red-700 px-2 py-0.5 rounded-full border border-red-200">
                🔥 {lang === 'fr' ? 'Épicé' : lang === 'ar' ? 'حار' : 'Spicy'}
              </span>
            )}
          </div>

          <h3 className={cn('text-sm font-bold text-[#111828] leading-snug', lang === 'ar' && 'text-right')}>
            {dish.name}
          </h3>

          {/* Description expansible */}
          <div className={cn('mt-1', lang === 'ar' && 'text-right')}>
            <p className={cn('text-xs text-[#99A1AF] leading-relaxed', !expanded && isLongDesc && 'line-clamp-2')}>
              {dish.description}
            </p>
            {isLongDesc && (
              <button
                onClick={(e) => { e.stopPropagation(); setExpanded(!expanded) }}
                className="text-[10px] font-bold text-[#C84B31] mt-0.5 hover:underline"
              >
                {expanded
                  ? (lang === 'fr' ? 'Voir moins' : lang === 'ar' ? 'أقل' : 'See less')
                  : (lang === 'fr' ? 'Voir plus' : lang === 'ar' ? 'المزيد' : 'See more')}
              </button>
            )}
          </div>
        </div>

        {/* Prix + bouton */}
        <div className={cn('flex items-center justify-between mt-3', lang === 'ar' && 'flex-row-reverse')}>
          <span className="text-base font-black text-[#111828]">{formatPrice(dish.price)}</span>

          {dish.available && (
            qty === 0 ? (
              <button
                onClick={onAdd}
                className="w-9 h-9 bg-[#C84B31] rounded-full flex items-center justify-center text-white shadow-md shadow-[#C84B31]/30 active:scale-90 transition-all duration-100 hover:bg-[#a83a23]"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-[#111828] rounded-full px-1 py-1">
                <button
                  onClick={onDecrease}
                  className="w-7 h-7 flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
                  </svg>
                </button>
                <span className="text-white text-sm font-bold w-4 text-center">{qty}</span>
                <button
                  onClick={onIncrease}
                  className="w-7 h-7 flex items-center justify-center text-white active:scale-90 transition-transform"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* Photo — carrée */}
      <div className="w-28 h-28 flex-shrink-0 relative self-center mr-3 my-3 rounded-xl overflow-hidden">
        {dish.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dish.photoUrl} alt={dish.name} className="w-full h-full object-cover" />
        ) : (
          <div className={cn(
            'w-full h-full bg-gradient-to-br flex items-center justify-center',
            GRADIENTS[gradientIdx]
          )}>
            <span className="text-4xl opacity-70">{dishEmoji(dish)}</span>
          </div>
        )}
        {qty > 0 && (
          <div className="absolute top-1.5 right-1.5 w-5 h-5 bg-[#C84B31] rounded-full flex items-center justify-center shadow-lg">
            <span className="text-white text-[10px] font-black">{qty}</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Menu View ──────────────────────────────────────────────────────────────
export default function MenuView({
  categories, cart, lang, customerName, restaurantName, hasOrder,
  onCartChange, onOpenCart, onPay, onCallServer,
}: {
  categories: MenuCategory[]
  cart: CartItem[]
  lang: Lang
  customerName: string
  restaurantName: string
  hasOrder: boolean
  onCartChange: (cart: CartItem[]) => void
  onOpenCart: () => void
  onPay: () => void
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
  const totalPrice = cart.reduce((s, i) => s + i.qty * i.dish.price, 0)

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
    if (existing.qty === 1) {
      onCartChange(cart.filter((c) => c.dish.id !== dish.id))
    } else {
      onCartChange(cart.map((c) => c.dish.id === dish.id ? { ...c, qty: c.qty - 1 } : c))
    }
  }

  const activeDishes = categories.find((c) => c.id === activeCat)?.dishes ?? []

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">

      {/* Header */}
      <div className="bg-[#111828] px-5 pt-12 pb-5 sticky top-0 z-20">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[#99A1AF] text-xs">
              {lang === 'fr' ? `Bonjour, ${customerName} 👋` : lang === 'ar' ? `مرحباً ${customerName} 👋` : `Hi, ${customerName} 👋`}
            </p>
            <h1 className="text-white text-lg font-bold">{restaurantName}</h1>
          </div>

          {/* Appeler le serveur */}
          <button
            onClick={handleCallServer}
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-500 active:scale-95',
              serverCalled
                ? 'bg-green-500 border border-green-400 shadow-lg shadow-green-500/30'
                : 'bg-white/10 hover:bg-white/15 border border-white/10'
            )}
          >
            {serverCalled ? (
              <>
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-xs font-bold text-white whitespace-nowrap">
                  {lang === 'fr' ? 'Serveur appelé !' : lang === 'ar' ? 'تم الاستدعاء !' : 'Waiter called!'}
                </span>
                {/* Barre de progression */}
                <span className="relative w-1.5 h-1.5">
                  <span className="absolute inset-0 rounded-full bg-white/40 animate-ping" />
                  <span className="relative block w-1.5 h-1.5 rounded-full bg-white" />
                </span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span className="text-xs font-semibold text-white">{tr.callServer}</span>
              </>
            )}
          </button>
        </div>

        {/* Onglets catégories */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1 -mx-1 px-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCat(cat.id)}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-150 flex-shrink-0',
                activeCat === cat.id
                  ? 'bg-white text-[#111828] shadow-sm'
                  : 'bg-white/10 text-[#99A1AF] hover:bg-white/15 border border-white/10'
              )}
            >
              <span>{cat.emoji}</span>
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Liste des plats */}
      <div className="flex-1 px-4 py-5 flex flex-col gap-3 pb-36">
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

        {/* Cash hint — toujours visible en bas de menu */}
        <div className="mt-2 bg-amber-50 border border-amber-200/80 rounded-2xl px-4 py-3 flex items-center gap-3">
          <span className="text-xl flex-shrink-0">💵</span>
          <p className="text-xs text-amber-700 leading-relaxed">
            {lang === 'fr'
              ? 'Pour payer en espèces, appelez simplement votre serveur avec le bouton en haut — il viendra encaisser.'
              : lang === 'ar'
              ? 'للدفع نقداً، اضغط على زر "استدعاء النادل" في الأعلى — سيأتي لتحصيل المبلغ.'
              : 'To pay in cash, simply tap "Call waiter" above — they will come to collect your payment.'}
          </p>
        </div>
      </div>

      {/* ── Bottom bar ─────────────────────────────────────────────────────── */}
      {(totalItems > 0 || hasOrder) && (
        <div className="fixed bottom-0 inset-x-0 p-4 max-w-md mx-auto">
          <div className="flex gap-2">
            {/* Cart / Ma commande */}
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

            {/* Payer */}
            {hasOrder && (
              <button
                onClick={onPay}
                className="flex-1 bg-[#C84B31] text-white py-4 rounded-2xl font-bold text-sm active:scale-[0.98] transition-all shadow-xl shadow-[#C84B31]/30 flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                <span>
                  {lang === 'fr' ? 'Payer l\'addition' : lang === 'ar' ? 'ادفع الآن' : 'Pay the bill'}
                </span>
              </button>
            )}

            {/* Payer (premier article, pas encore d'ordre soumis) */}
            {!hasOrder && totalItems > 0 && (
              <button
                onClick={onOpenCart}
                className="w-12 h-[56px] bg-[#C84B31] rounded-2xl flex items-center justify-center text-white shadow-xl shadow-[#C84B31]/30 active:scale-95 transition-transform flex-shrink-0"
                title={lang === 'fr' ? 'Valider' : lang === 'ar' ? 'تأكيد' : 'Confirm'}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
