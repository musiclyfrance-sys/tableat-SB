'use client'
import { useState, useEffect } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'
import DishDetailModal from './DishDetailModal'

// ─── Personnalisation plats (migration 011) ─────────────────────────────────
// Un plat peut avoir N groupes de choix ("Cuisson", "Accompagnement").
// Chaque groupe est soit 'single' (radio, 1 choix) soit 'multi' (checkbox).
// Les options peuvent porter un supplément de prix (priceDelta).
export type ModifierOption = {
  id: string
  name: string
  priceDelta: number
  isAvailable: boolean
}

export type ModifierGroup = {
  id: string
  name: string
  subtitle: string | null
  selectionMode: 'single' | 'multi'
  isRequired: boolean
  minSelect: number
  maxSelect: number | null
  options: ModifierOption[]
}

export type SelectedModifier = {
  groupId: string
  optionId: string
  groupName: string
  optionName: string
  priceDelta: number
}

export type MenuDish = {
  id: string
  name: string
  description: string
  price: number
  photoUrl: string | null
  tags: ('vege' | 'spicy')[]
  isNew: boolean
  available: boolean
  modifierGroups?: ModifierGroup[]
}

export type MenuCategory = {
  id: string
  name: string
  name_ar?: string | null
  name_en?: string | null
  emoji: string
  // Photo de section (migration 013). null si pas d'image.
  imageUrl?: string | null
  dishes: MenuDish[]
}

export type CartItem = {
  /**
   * Identifiant unique de LIGNE de panier.
   * Avant migration 011 : simple dish.id (1 ligne par plat).
   * Depuis : `${dish.id}__${signature modifiers}` pour qu'un même plat avec
   * 2 personnalisations différentes (frites vs patate douce) fasse 2 lignes.
   */
  lineId: string
  dish: MenuDish
  qty: number
  note: string
  selectedModifiers: SelectedModifier[]
}

/** Construit un id de ligne stable à partir d'un plat + ses modifiers. */
export function buildCartLineId(dishId: string, mods: SelectedModifier[]): string {
  if (!mods.length) return dishId
  const sig = mods
    .slice()
    .sort((a, b) => a.groupId.localeCompare(b.groupId) || a.optionId.localeCompare(b.optionId))
    .map((m) => `${m.groupId}:${m.optionId}`)
    .join(',')
  return `${dishId}__${sig}`
}

/** Prix unitaire d'une ligne (plat + suppléments modifiers). */
export function cartLineUnitPrice(item: CartItem): number {
  const extras = item.selectedModifiers.reduce((s, m) => s + (m.priceDelta ?? 0), 0)
  return item.dish.price + extras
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

// ── Dish Card ──────────────────────────────────────────────────────────────
// Depuis le refactor avril 2026 : un seul modal unifié pour tous les plats.
// - Tap sur la carte (partout, sauf contrôle -/+ d'un plat simple déjà au panier)
//   → ouvre DishDetailModal avec photo, description, prix et modifiers éventuels.
// - Plat SANS modifiers : qty +/- inline sur la carte une fois ajouté (comme avant).
// - Plat AVEC modifiers : chaque ajout = nouveau passage dans le modal (choix
//   des options), retrait via le panier pour éviter l'ambiguïté.
function DishCard({
  dish, aggregatedQty, lang,
  onAddSimple, onAddWithModifiers, onIncrease, onDecrease,
}: {
  dish: MenuDish
  aggregatedQty: number
  lang: Lang
  onAddSimple: () => void
  onAddWithModifiers: (mods: SelectedModifier[], note: string) => void
  onIncrease: () => void
  onDecrease: () => void
}) {
  const hasModifiers = !!(dish.modifierGroups && dish.modifierGroups.length > 0)
  const qty = aggregatedQty
  const [detailOpen, setDetailOpen] = useState(false)
  const [bounce, setBounce] = useState<'up' | 'down' | null>(null)
  const gradientIdx = dish.name.charCodeAt(0) % GRADIENTS.length

  const openDetail = () => {
    if (!dish.available) return
    setDetailOpen(true)
  }

  // Ajout depuis le modal (plats simples ET plats à modifiers).
  const handleAddFromModal = (mods: SelectedModifier[], note: string) => {
    setBounce('up')
    setTimeout(() => setBounce(null), 300)
    if (mods.length === 0 && !hasModifiers) {
      onAddSimple()
    } else {
      onAddWithModifiers(mods, note)
    }
    setDetailOpen(false)
  }

  const handleIncrease = (e: React.MouseEvent) => {
    e.stopPropagation()
    setBounce('up')
    setTimeout(() => setBounce(null), 300)
    if (hasModifiers) {
      // Plats à modifiers : ré-ouvrir le modal pour choisir une nouvelle combo
      setDetailOpen(true)
    } else {
      onIncrease()
    }
  }
  const handleDecrease = (e: React.MouseEvent) => {
    e.stopPropagation()
    setBounce('down')
    setTimeout(() => setBounce(null), 300)
    onDecrease()
  }

  return (
    <>
      <button
        type="button"
        onClick={openDetail}
        disabled={!dish.available}
        className={cn(
          'w-full text-left bg-white rounded-2xl shadow-[0_2px_16px_rgba(17,24,40,0.07)] overflow-hidden',
          'flex items-stretch transition-all duration-200',
          dish.available && 'active:scale-[0.99] hover:shadow-[0_4px_20px_rgba(17,24,40,0.1)]',
          qty > 0 && 'ring-2 ring-[#C84B31]/20 shadow-[0_4px_20px_rgba(200,75,49,0.1)]'
        )}
      >
        {/* Photo carrée — à gauche. Gradient en fond pour voir quelque chose PENDANT que l'image charge (fix bug Briouates) */}
        <div className={cn(
          'w-[100px] h-[100px] flex-shrink-0 relative m-3 rounded-xl overflow-hidden bg-gradient-to-br',
          GRADIENTS[gradientIdx]
        )}>
          {/* Fallback emoji toujours présent en fond */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-3xl opacity-70">{dishEmoji(dish)}</span>
          </div>

          {dish.photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dish.photoUrl}
              alt={dish.name}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover"
            />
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
              'absolute top-1.5 right-1.5 w-5 h-5 bg-[#C84B31] rounded-full flex items-center justify-center shadow-lg transition-all duration-200 z-10',
              bounce === 'up' && 'scale-125',
              bounce === 'down' && 'scale-75'
            )}>
              <span className="text-white text-[10px] font-black">{qty}</span>
            </div>
          )}
        </div>

        {/* Infos — droite. p-3 partout pour symétrie parfaite avec photo (m-3). items-stretch sur le parent + flex col justify-between → le "+" est bien en bas-droit, à 12px du bord, comme la photo. */}
        <div className={cn(
          'flex-1 pl-0 pr-3 py-3 flex flex-col justify-between min-w-0 transition-opacity duration-200',
          !dish.available && 'opacity-50'
        )}>
          <div>
            {/* Badge "Nouveau" seul en haut — les emojis (vege/spicy) sont à côté du nom (feedback Yassir) */}
            {dish.isNew && (
              <div className={cn('mb-1', lang === 'ar' && 'text-right')}>
                <span className="text-[9px] font-bold bg-[#C84B31] text-white px-1.5 py-0.5 rounded-full leading-none inline-block">
                  {lang === 'fr' ? 'Nouveau' : lang === 'ar' ? 'جديد' : 'New'}
                </span>
              </div>
            )}

            <h3 className={cn('text-sm font-bold text-[#111828] leading-snug line-clamp-2', lang === 'ar' && 'text-right')}>
              {dish.name}
              {dish.tags.includes('vege') && <span className={cn('text-[13px]', lang === 'ar' ? 'mr-1' : 'ml-1')}>🌿</span>}
              {dish.tags.includes('spicy') && <span className={cn('text-[13px]', lang === 'ar' ? 'mr-1' : 'ml-1')}>🔥</span>}
            </h3>

            {dish.description && (
              <p className={cn('text-[11px] text-[#99A1AF] line-clamp-1 mt-0.5', lang === 'ar' && 'text-right')}>
                {dish.description}
              </p>
            )}
          </div>

          {/* Prix + contrôles */}
          <div className={cn('flex items-center justify-between', lang === 'ar' && 'flex-row-reverse')}>
            <span className="text-base font-black text-[#111828]">{formatPrice(dish.price)}</span>

            {dish.available && (
              hasModifiers || qty === 0 ? (
                // Bouton "+" → ouvre le modal unifié (photo + détails + modifiers si présents)
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); openDetail() }}
                  className="w-9 h-9 flex items-center justify-center bg-[#C84B31] rounded-full text-white shadow-md shadow-[#C84B31]/25 active:scale-90 transition-all duration-100 hover:bg-[#a83a23] flex-shrink-0"
                  title={hasModifiers
                    ? (lang === 'fr' ? 'Personnaliser et ajouter' : lang === 'ar' ? 'تخصيص وإضافة' : 'Customize and add')
                    : (lang === 'fr' ? 'Voir le plat' : lang === 'ar' ? 'عرض الطبق' : 'View dish')
                  }
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              ) : (
                <div className="flex items-center gap-1 bg-[#111828] rounded-full px-1 py-1">
                  <button type="button" onClick={handleDecrease} className="w-7 h-7 flex items-center justify-center text-white active:scale-90 transition-transform rounded-full">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
                    </svg>
                  </button>
                  <span className={cn(
                    'text-white text-sm font-black w-5 text-center transition-all duration-150',
                    bounce === 'up' && 'scale-125',
                    bounce === 'down' && 'scale-75'
                  )}>{qty}</span>
                  <button type="button" onClick={handleIncrease} className="w-7 h-7 flex items-center justify-center text-white active:scale-90 transition-transform rounded-full">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      </button>

      {/* Modal unifié : photo + description + prix + modifiers + CTA "Ajouter ce plat · X MAD" */}
      {detailOpen && (
        <DishDetailModal
          dish={dish}
          lang={lang}
          onClose={() => setDetailOpen(false)}
          onAdd={handleAddFromModal}
        />
      )}
    </>
  )
}

// ── Menu View ──────────────────────────────────────────────────────────────
export default function MenuView({
  categories, cart, lang, customerName, restaurantName, restaurantLogo,
  confirmedOrders, initialSectionId,
  onCartChange, onOpenCart, onGoToPayment, onCallServer,
}: {
  categories: MenuCategory[]
  cart: CartItem[]
  lang: Lang
  customerName: string
  restaurantName: string
  restaurantLogo?: string | null
  confirmedOrders?: any[]
  /**
   * Catégorie à activer au montage (depuis le SectionPicker). Si vide ou
   * introuvable dans `categories`, fallback sur la 1ère catégorie.
   */
  initialSectionId?: string
  onCartChange: (cart: CartItem[]) => void
  onOpenCart: () => void
  onGoToPayment: () => void
  onCallServer: () => void
}) {
  const tr = translations[lang]
  // Catégorie active : priorité à initialSectionId (si valide), sinon 1ère catégorie
  const resolvedInitial =
    initialSectionId && categories.some((c) => c.id === initialSectionId)
      ? initialSectionId
      : categories[0]?.id ?? ''
  const [activeCat, setActiveCat] = useState(resolvedInitial)
  const [serverCalled, setServerCalled] = useState(false)

  // Si initialSectionId change (navigation retour depuis SectionPicker), on met
  // à jour l'onglet actif et on scrolle en haut.
  useEffect(() => {
    if (initialSectionId && categories.some((c) => c.id === initialSectionId)) {
      setActiveCat(initialSectionId)
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSectionId])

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

  // Quantité totale pour un plat (somme de toutes les lignes — utile pour le badge
  // sur la carte quand un même plat existe en plusieurs variantes : burger+frites
  // + burger+patate → badge = 2).
  const getAggregatedQty = (dishId: string) =>
    cart.filter((c) => c.dish.id === dishId).reduce((s, c) => s + c.qty, 0)

  // Ajout d'un plat SANS modifiers : 1 seule ligne possible (lineId = dish.id)
  const addSimpleDish = (dish: MenuDish) => {
    const lineId = buildCartLineId(dish.id, [])
    const existing = cart.find((c) => c.lineId === lineId)
    if (existing) {
      onCartChange(cart.map((c) => c.lineId === lineId ? { ...c, qty: c.qty + 1 } : c))
    } else {
      onCartChange([
        ...cart,
        { lineId, dish, qty: 1, note: '', selectedModifiers: [] },
      ])
    }
  }

  // Ajout d'une ligne AVEC modifiers : lineId unique par combo.
  // Si la même combo existe déjà → on incrémente. Sinon, nouvelle ligne.
  const addLineWithModifiers = (
    dish: MenuDish,
    mods: SelectedModifier[],
    note: string,
  ) => {
    const lineId = buildCartLineId(dish.id, mods)
    const existing = cart.find((c) => c.lineId === lineId)
    if (existing) {
      onCartChange(cart.map((c) => c.lineId === lineId ? { ...c, qty: c.qty + 1 } : c))
    } else {
      onCartChange([
        ...cart,
        { lineId, dish, qty: 1, note, selectedModifiers: mods },
      ])
    }
  }

  // + sur la carte — pour plats simples uniquement.
  const increaseSimple = (dish: MenuDish) => addSimpleDish(dish)

  // - sur la carte — pour plats simples uniquement (ligne sans modifiers).
  const decreaseSimple = (dish: MenuDish) => {
    const lineId = buildCartLineId(dish.id, [])
    const existing = cart.find((c) => c.lineId === lineId)
    if (!existing) return
    if (existing.qty === 1) {
      onCartChange(cart.filter((c) => c.lineId !== lineId))
    } else {
      onCartChange(cart.map((c) => c.lineId === lineId ? { ...c, qty: c.qty - 1 } : c))
    }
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
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 1.25rem)' }}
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

        {/* Category tabs — bande rouge distincte (entre-deux, feedback Yassir) */}
        <div className="-mx-4 px-4 py-3 mt-4 bg-[#C84B31]">
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 items-center">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCat(cat.id)}
                className={cn(
                  'flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-150 flex-shrink-0',
                  activeCat === cat.id
                    ? 'bg-white text-[#C84B31] shadow-sm'
                    : 'bg-white/20 text-white hover:bg-white/30'
                )}
              >
                {cat.emoji && <span>{cat.emoji}</span>}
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
            aggregatedQty={getAggregatedQty(dish.id)}
            lang={lang}
            onAddSimple={() => addSimpleDish(dish)}
            onAddWithModifiers={(mods, note) => addLineWithModifiers(dish, mods, note)}
            onIncrease={() => increaseSimple(dish)}
            onDecrease={() => decreaseSimple(dish)}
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
