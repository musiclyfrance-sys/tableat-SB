'use client'
import { useState, useEffect, useRef } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { createClient } from '@/lib/supabase/client'
import { getTableOrders, markItemsPaid, markItemsForCashPending, createServerCall, type OrderWithItems } from '@/lib/supabase/queries'
import { closeSessionAction } from '@/app/(dashboard)/order-actions'

// V1 : cash + carte côté client.
// Pourboire intégré UNIQUEMENT pour la carte (redistribué équitablement entre serveurs).
// Pour le cash : le client donne ce qu'il veut directement au serveur (pour lui).
type PayMethod = 'cash' | 'card' | null
type SplitMode = 'all' | 'select'

interface Props {
  cart: any[]
  tableOrders: OrderWithItems[]
  lang: Lang
  customerName: string
  customerEmail: string
  sessionId: string
  tableId: string
  restaurantId: string
  onBack: () => void
  // allServed=true → tous les plats déjà à table → confirmation directe
  // allServed=false → paiement anticipé → TrackingView d'abord
  onConfirm: (allServed?: boolean) => void
}

export default function PaymentView({
  tableOrders: initialOrders,
  lang,
  customerName,
  customerEmail,
  sessionId,
  tableId,
  restaurantId,
  onBack,
  onConfirm,
}: Props) {

  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders)
  const [splitMode, setSplitMode] = useState<SplitMode>('all')
  const [method, setMethod] = useState<PayMethod>(null)
  const [tipAmount, setTipAmount] = useState<number | null>(null)
  const [customTip, setCustomTip] = useState('')
  const [customTipActive, setCustomTipActive] = useState(false)
  const [loading, setLoading] = useState(false)
  // État "Le serveur arrive" — affiché après validation paiement cash
  const [cashWaiting, setCashWaiting] = useState(false)
  // En mode "select" : set des item IDs que JE veux payer
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set())
  // Ref vers le recap pour scroll automatique quand l'utilisateur active le mode sélection
  const recapRef = useRef<HTMLDivElement>(null)

  const label = (fr: string, ar: string, en: string) =>
    lang === 'fr' ? fr : lang === 'ar' ? ar : en

  // ── Realtime : écouter les paiements des autres ────────────────────────────
  useEffect(() => {
    const sb = createClient()
    const channel = sb
      .channel(`payment-${tableId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_items' }, () => {
        getTableOrders(tableId).then(setOrders)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        getTableOrders(tableId).then(setOrders)
      })
      .subscribe()
    return () => { sb.removeChannel(channel) }
  }, [tableId])

  // ── Calculs ───────────────────────────────────────────────────────────────
  // Tous les items non encore payés de la table
  const allUnpaidItems = orders.flatMap((o) =>
    (o.order_items as any[]).filter((i) => !i.is_paid).map((i) => ({ ...i, order_id: o.id }))
  )
  // Tous les items déjà payés (pour les afficher en grisé)
  const allPaidItems = orders.flatMap((o) =>
    (o.order_items as any[]).filter((i) => i.is_paid).map((i) => ({ ...i, order_id: o.id }))
  )

  const unpaidTotal = allUnpaidItems.reduce((s, i) => s + i.dish_price * i.quantity, 0)

  const mySubtotal = splitMode === 'all'
    ? unpaidTotal
    : allUnpaidItems
        .filter((i) => selectedItemIds.has(i.id))
        .reduce((s, i) => s + i.dish_price * i.quantity, 0)

  // Pourboire actif UNIQUEMENT pour la carte (pas pour le cash)
  const activeTip = method === 'card'
    ? (customTipActive
        ? (parseFloat(customTip.replace(',', '.')) || 0)
        : (tipAmount ?? 0))
    : 0

  const grandTotal = mySubtotal + activeTip

  const canPay = method !== null && grandTotal > 0

  const toggleItem = (itemId: string) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev)
      next.has(itemId) ? next.delete(itemId) : next.add(itemId)
      return next
    })
  }

  // ── Listener : session fermée EXTÉRIEUREMENT (manager libère ou cash confirmé) ──
  // S'applique quand le client N'A PAS initié le paiement cash (cashWaiting=false).
  // Ex : l'ami à côté paie pour tout le monde → session se ferme → on redirige.
  useEffect(() => {
    if (cashWaiting || !sessionId) return   // cashWaiting a son propre listener
    const sb = createClient()

    const checkSessionClosed = async () => {
      const { data } = await (sb as any)
        .from('sessions')
        .select('status')
        .eq('id', sessionId)
        .maybeSingle()
      if (data?.status === 'closed') {
        const { data: ordersData } = await (sb as any)
          .from('orders')
          .select('status')
          .eq('session_id', sessionId)
        const allServed =
          (ordersData ?? []).length > 0 &&
          (ordersData ?? []).every((o: any) => o.status === 'delivered')
        onConfirm(allServed)
      }
    }

    checkSessionClosed()

    const channel = sb
      .channel(`session-ext-${sessionId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, checkSessionClosed)
      .subscribe()

    const interval = setInterval(checkSessionClosed, 2000)
    return () => { sb.removeChannel(channel); clearInterval(interval) }
  }, [cashWaiting, sessionId, onConfirm])

  // ── Listener : session fermée après paiement cash confirmé par le manager ──
  useEffect(() => {
    if (!cashWaiting || !sessionId) return
    const sb = createClient()

    const checkSessionClosed = async () => {
      const { data } = await (sb as any)
        .from('sessions')
        .select('status')
        .eq('id', sessionId)
        .maybeSingle()
      if (data?.status === 'closed') {
        const { data: ordersData } = await (sb as any)
          .from('orders')
          .select('status')
          .eq('session_id', sessionId)
        const allServed = (ordersData ?? []).length > 0 &&
          (ordersData ?? []).every((o: any) => o.status === 'delivered')
        onConfirm(allServed)
      }
    }

    checkSessionClosed()

    const channel = sb
      .channel(`session-close-${sessionId}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'sessions',
      }, () => { checkSessionClosed() })
      .subscribe()

    const interval = setInterval(checkSessionClosed, 2000)
    return () => { sb.removeChannel(channel); clearInterval(interval) }
  }, [cashWaiting, sessionId, onConfirm])

  // ── Paiement ──────────────────────────────────────────────────────────────
  const handlePay = async () => {
    if (!canPay || loading) return
    setLoading(true)
    try {
      if (method === 'cash') {
        // ─── CASH ─────────────────────────────────────────────────────────
        // Pas de pourboire dans l'app (donné au serveur directement en cash).
        // 1. On marque les items du payeur avec paid_by (sans is_paid encore)
        //    → côté manager, on voit "Sofia attend de payer 55 MAD cash"
        //    → quand manager confirme l'encaissement, paid_by est préservé
        //      → badge "✓ Payé par Sofia" en vert (cohérent avec split bill carte)
        const itemsToTag = splitMode === 'all'
          ? allUnpaidItems.map((i) => i.id)
          : allUnpaidItems.filter((i) => selectedItemIds.has(i.id)).map((i) => i.id)
        await markItemsForCashPending({
          itemIds: itemsToTag,
          paidBy: customerName || customerEmail,
        })
        // 2. On notifie le serveur + écran d'attente jusqu'à confirmation manager.
        await createServerCall({
          restaurantId,
          sessionId,
          tableId,
          reason: 'payment_cash',
          guestName: customerName,
        })
        setCashWaiting(true)
      } else {
        // ─── CARTE ────────────────────────────────────────────────────────
        if (splitMode === 'all') {
          for (const order of orders) {
            const unpaidInOrder = (order.order_items as any[]).filter((i) => !i.is_paid)
            if (unpaidInOrder.length === 0) continue
            await markItemsPaid({
              itemIds:       unpaidInOrder.map((i) => i.id),
              paidBy:        customerEmail || customerName,
              orderId:       order.id,
              tipAmount:     activeTip,
              paymentMethod: 'card',
            })
          }
        } else {
          const grouped: Record<string, string[]> = {}
          allUnpaidItems
            .filter((i) => selectedItemIds.has(i.id))
            .forEach((i) => {
              if (!grouped[i.order_id]) grouped[i.order_id] = []
              grouped[i.order_id].push(i.id)
            })
          for (const [orderId, itemIds] of Object.entries(grouped)) {
            await markItemsPaid({
              itemIds,
              paidBy:        customerEmail || customerName,
              orderId,
              tipAmount:     selectedItemIds.size > 0 ? activeTip : 0,
              paymentMethod: 'card',
            })
          }
        }
        await closeSessionAction(sessionId, tableId)
        const allServed = orders.every((o) => (o as any).status === 'delivered')
        onConfirm(allServed)
      }
    } catch (err) {
      console.error('Erreur paiement:', err)
    } finally {
      setLoading(false)
    }
  }

  // ── Écran "Addition réglée !" — quelqu'un d'autre a tout payé ──────────────
  if (!cashWaiting && orders.length > 0 && allUnpaidItems.length === 0) {
    const payerName = allPaidItems.find((i: any) => i.paid_by)?.paid_by ?? null
    return (
      <div className="min-h-screen bg-[#111828] flex flex-col items-center justify-center px-6">
        <div className="flex flex-col items-center gap-5 text-center">
          <div className="relative w-24 h-24">
            <div className="w-24 h-24 bg-green-500/20 rounded-full animate-ping absolute inset-0" />
            <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center relative shadow-xl shadow-green-500/30">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>

          <div>
            <h2 className="text-white text-2xl font-bold mb-2">
              {label('Addition réglée ! 🎉', 'تم دفع الحساب ! 🎉', 'Bill settled! 🎉')}
            </h2>
            <p className="text-white/60 text-sm leading-relaxed max-w-xs">
              {payerName
                ? label(
                    `${payerName} a payé pour tout le monde. Merci ! 🙏`,
                    `${payerName} دفع للجميع. شكراً ! 🙏`,
                    `${payerName} paid for everyone. Thank you! 🙏`
                  )
                : label(
                    "L'addition a été réglée. Bon appétit !",
                    'تم تسديد الحساب. شهية طيبة!',
                    'The bill has been settled. Enjoy your meal!'
                  )}
            </p>
          </div>

          <button
            onClick={onBack}
            className="mt-4 px-8 py-3.5 bg-white/10 text-white rounded-2xl font-semibold active:scale-[0.98] transition-transform"
          >
            {label('Retour au menu', 'العودة للقائمة', 'Back to menu')}
          </button>
        </div>
      </div>
    )
  }

  // ── Écran "Le serveur arrive" (après paiement cash validé) ──────────────────
  if (cashWaiting) {
    return (
      <div className="min-h-screen bg-[#111828] flex flex-col items-center justify-center px-6">
        <div className="flex flex-col items-center gap-5 text-center">
          <div className="relative w-24 h-24">
            <div className="w-24 h-24 bg-[#C84B31]/20 rounded-full animate-ping absolute inset-0" />
            <div className="w-24 h-24 bg-[#C84B31] rounded-full flex items-center justify-center relative">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
          </div>

          <div>
            <h2 className="text-white text-2xl font-bold mb-2">
              {lang === 'fr' ? 'Le serveur arrive !' : lang === 'ar' ? 'النادل في الطريق !' : 'The waiter is coming!'}
            </h2>
            <p className="text-white/60 text-sm leading-relaxed max-w-xs">
              {lang === 'fr'
                ? 'Votre demande a bien été envoyée. Le serveur va venir encaisser votre addition.'
                : lang === 'ar'
                ? 'تم إرسال طلبك. سيأتي النادل قريباً لاستلام المبلغ.'
                : 'Your request has been sent. The waiter will come to collect your payment.'}
            </p>
          </div>

          <div className="flex gap-2 mt-2">
            {[0, 1, 2].map((i) => (
              <div key={i}
                className="w-2.5 h-2.5 bg-white/40 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 200}ms` }}
              />
            ))}
          </div>

          <div className="mt-4 bg-white/10 rounded-2xl px-6 py-4">
            <p className="text-white/50 text-xs mb-1">
              {lang === 'fr' ? 'Montant à régler' : lang === 'ar' ? 'المبلغ المستحق' : 'Amount due'}
            </p>
            <p className="text-white text-3xl font-black">{formatPrice(grandTotal)}</p>
          </div>

          <button
            onClick={onBack}
            className="mt-4 text-white/40 text-sm underline underline-offset-2"
          >
            {lang === 'fr' ? 'Retour au menu' : lang === 'ar' ? 'العودة للقائمة' : 'Back to menu'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">

      {/* Header */}
      <div className="bg-[#111828] px-4 pt-12 pb-5 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors active:scale-90 flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <p className="text-[#99A1AF] text-xs">{customerName}</p>
            <h1 className="text-white text-lg font-bold">
              {label('Payer l\'addition', 'الدفع', 'Pay the bill')}
            </h1>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4 pb-10">

        {/* ── Recap de la table ── */}
        <div ref={recapRef} className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(17,24,40,0.06)] overflow-hidden">
          <div className="px-4 pt-4 pb-2">
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3">
              {label('Commandes de la table', 'طلبات الطاولة', 'Table orders')}
            </p>

            {/* ── Instruction claire en mode sélection ── */}
            {splitMode === 'select' && orders.length > 0 && allUnpaidItems.length > 0 && (
              <div className="mb-4 bg-[#C84B31]/8 border-2 border-[#C84B31]/25 rounded-xl px-4 py-3 flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#C84B31] flex items-center justify-center flex-shrink-0 shadow-sm">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#111828] leading-snug mb-0.5">
                    {label(
                      'Cochez les plats que vous voulez payer',
                      'ضع علامة على الأطباق التي تريد دفعها',
                      'Check the dishes you want to pay for',
                    )}
                  </p>
                  <p className="text-xs text-[#111828]/70 leading-relaxed">
                    {label(
                      'Touchez chaque case à gauche du plat pour le sélectionner.',
                      'المس المربع على يسار كل طبق لتحديده.',
                      'Tap the box on the left of each dish to select it.',
                    )}
                  </p>
                </div>
              </div>
            )}

            {orders.length === 0 ? (
              <p className="text-sm text-[#99A1AF] text-center py-4">
                {label('Aucune commande en cours', 'لا توجد طلبات', 'No active orders')}
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {orders.map((order) => {
                  const guestName = (order.session as any)?.guest_name ?? '?'
                  return (
                    <div key={order.id}>
                      <p className="text-[11px] font-bold text-[#C84B31] mb-1.5 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        {guestName}
                      </p>
                      {(order.order_items as any[]).map((item) => {
                        const isSelectable = splitMode === 'select' && !item.is_paid
                        const isSelected = selectedItemIds.has(item.id)
                        // En mode sélection : toute la ligne devient cliquable (plus simple à utiliser)
                        const RowTag: any = isSelectable ? 'button' : 'div'
                        return (
                          <RowTag
                            key={item.id}
                            {...(isSelectable ? {
                              onClick: () => toggleItem(item.id),
                              type: 'button',
                              'aria-pressed': isSelected,
                            } : {})}
                            className={cn(
                              'w-full flex items-center gap-3 py-2 text-left transition-all',
                              isSelectable && 'rounded-lg px-2 -mx-2 active:bg-[#C84B31]/5',
                              isSelectable && isSelected && 'bg-[#C84B31]/5',
                              item.is_paid && 'opacity-40'
                            )}
                          >
                            {isSelectable && (
                              <span
                                className={cn(
                                  'w-7 h-7 rounded-lg border-2 flex items-center justify-center flex-shrink-0 transition-all',
                                  isSelected
                                    ? 'bg-[#C84B31] border-[#C84B31] shadow-sm'
                                    : 'border-[#99A1AF]/50 bg-white'
                                )}
                                aria-hidden="true"
                              >
                                {isSelected && (
                                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3.5} d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                              </span>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className={cn(
                                'text-sm font-medium',
                                item.is_paid ? 'line-through text-[#99A1AF]' : 'text-[#111828]'
                              )}>
                                <span className="text-[#C84B31] text-xs font-bold mr-1">{item.quantity}×</span>
                                {item.dish_name}
                              </p>
                              {item.is_paid && item.paid_by && (
                                <p className="text-[10px] text-green-500 mt-0.5">
                                  ✓ {label('Payé par', 'دفع من قِبل', 'Paid by')} {item.paid_by}
                                </p>
                              )}
                            </div>
                            <span className={cn(
                              'text-sm font-bold flex-shrink-0',
                              item.is_paid ? 'text-[#99A1AF] line-through' : 'text-[#111828]'
                            )}>
                              {formatPrice(item.dish_price * item.quantity)}
                            </span>
                          </RowTag>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Total table */}
          <div className="border-t border-[#F7F8FA] px-4 py-3 space-y-1">
            {allPaidItems.length > 0 && (
              <div className="flex justify-between text-xs text-green-500">
                <span>{label('Déjà réglé', 'تم دفعه', 'Already paid')}</span>
                <span>- {formatPrice(allPaidItems.reduce((s, i) => s + i.dish_price * i.quantity, 0))}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-sm font-bold text-[#99A1AF]">
                {label('Reste à payer', 'المبلغ المتبقي', 'Remaining')}
              </span>
              <span className="text-base font-black text-[#111828]">{formatPrice(unpaidTotal)}</span>
            </div>
          </div>
        </div>

        {/* ── Qui paye ? ── */}
        {orders.length > 0 && (
          <div>
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-2 px-1">
              {label('Qui paye ?', 'من يدفع؟', 'Who pays?')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => { setSplitMode('all'); setSelectedItemIds(new Set()) }}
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
                  {label('Je règle tout ce qui reste', 'أدفع كل ما تبقى', 'I cover everything left')}
                </p>
              </button>

              <button
                onClick={() => {
                  setSplitMode('select')
                  setSelectedItemIds(new Set())
                  // Scroll vers le recap pour que l'utilisateur voie immédiatement les cases à cocher
                  setTimeout(() => {
                    recapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }, 50)
                }}
                className={cn(
                  'bg-white rounded-2xl p-4 text-left transition-all duration-150 active:scale-[0.98] shadow-[0_2px_8px_rgba(17,24,40,0.05)]',
                  splitMode === 'select' ? 'ring-2 ring-[#C84B31]' : ''
                )}
              >
                <span className="text-xl mb-2 block">✅</span>
                <p className="text-sm font-bold text-[#111828] leading-tight">
                  {label('Je choisis mes plats', 'أختار أطباقي', 'I pick my dishes')}
                </p>
                <p className="text-xs text-[#99A1AF] mt-0.5">
                  {label('Je coche ce que je paye', 'أحدد ما أدفعه', 'I tick what I pay')}
                </p>
              </button>
            </div>

            {splitMode === 'select' && (
              <div className={cn(
                'mt-2 rounded-xl px-4 py-3 flex items-center justify-between transition-all',
                mySubtotal > 0 ? 'bg-[#C84B31]/5 border border-[#C84B31]/20' : 'bg-[#F7F8FA] border border-[#99A1AF]/10'
              )}>
                <p className={cn('text-xs font-semibold', mySubtotal > 0 ? 'text-[#C84B31]' : 'text-[#99A1AF]')}>
                  {label('Ma sélection', 'اختياري', 'My selection')}
                </p>
                <span className={cn('text-lg font-black', mySubtotal > 0 ? 'text-[#C84B31]' : 'text-[#99A1AF]')}>
                  {formatPrice(mySubtotal)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ── Mode de paiement ── */}
        {orders.length > 0 && (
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
        )}

        {/* ── Pourboire (CARTE UNIQUEMENT) ── */}
        {method === 'card' && (
          <div>
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-2 px-1">
              {label('Pourboire', 'إكرامية', 'Tip')}
            </p>
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => { setTipAmount(null); setCustomTipActive(false); setCustomTip('') }}
                className={cn(
                  'py-3 rounded-xl text-xs font-bold transition-all',
                  tipAmount === null && !customTipActive ? 'bg-[#111828] text-white' : 'bg-white text-[#99A1AF] shadow-sm'
                )}
              >
                {label('Non merci', 'لا شكراً', 'No thanks')}
              </button>
              {[5, 10, 20].map((mad) => (
                <button
                  key={mad}
                  onClick={() => { setTipAmount(mad); setCustomTipActive(false); setCustomTip('') }}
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
              onClick={() => { setTipAmount(null); setCustomTipActive(true) }}
              className={cn(
                'w-full mt-2 py-3 rounded-xl text-xs font-bold transition-all',
                customTipActive ? 'bg-[#111828] text-white' : 'bg-white text-[#99A1AF] shadow-sm'
              )}
            >
              {label('Montant libre', 'مبلغ آخر', 'Custom amount')}
            </button>
            {customTipActive && (
              <div className="relative mt-2">
                <input
                  autoFocus
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={customTip}
                  onChange={(e) => setCustomTip(e.target.value.replace('-', ''))}
                  placeholder="0"
                  className="w-full px-4 py-3 pr-16 rounded-xl text-sm text-[#111828] border border-[#99A1AF]/20 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
                  dir="ltr"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#99A1AF]">MAD</span>
              </div>
            )}
          </div>
        )}

        {/* ── Note pourboire (CASH UNIQUEMENT) ── */}
        {method === 'cash' && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-start gap-3">
            <span className="text-xl flex-shrink-0">💡</span>
            <div>
              <p className="text-sm font-bold text-amber-900 mb-0.5">
                {label('Un pourboire ?', 'إكرامية ؟', 'A tip?')}
              </p>
              <p className="text-xs text-amber-800/80 leading-relaxed">
                {label(
                  "Remettez ce que vous voulez directement au serveur en cash à la fin du repas. C'est pour lui 🙏",
                  'يمكنك إعطاء النادل ما تشاء نقداً مباشرة في نهاية الوجبة. هذا له 🙏',
                  'Hand any amount directly to the waiter in cash at the end of the meal. It\'s for them 🙏'
                )}
              </p>
            </div>
          </div>
        )}

        {/* ── CTA paiement ── */}
        {method && (
          <div className="mt-2">
            <div className="bg-white rounded-2xl px-5 py-4 mb-3 flex items-center justify-between shadow-[0_2px_12px_rgba(17,24,40,0.06)]">
              <div className="flex flex-col gap-0.5">
                {activeTip > 0 && (
                  <span className="text-[10px] text-[#99A1AF]">
                    {label('Dont pourboire', 'منه إكرامية', 'incl. tip')} {formatPrice(activeTip)}
                  </span>
                )}
                <span className="text-sm font-semibold text-[#99A1AF]">
                  {label('Total à payer', 'المبلغ الإجمالي', 'Total to pay')}
                </span>
              </div>
              <span className="text-2xl font-black text-[#111828]">{formatPrice(grandTotal)}</span>
            </div>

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
                  {label('Payer par carte', 'ادفع بالبطاقة', 'Pay by card')} — {formatPrice(grandTotal)}
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {label('Appeler le serveur', 'استدع النادل', 'Call waiter')} — {formatPrice(grandTotal)}
                </>
              )}
            </button>

            <p className="mt-3 text-[10px] italic text-[#99A1AF]/60 leading-relaxed text-center">
              {lang === 'ar'
                ? 'باستخدام Tableat، فإنك توافق على شروط الاستخدام وسياسة الخصوصية.'
                : lang === 'en'
                ? 'By using Tableat, you agree to our Terms of Use and Privacy Policy.'
                : 'En utilisant Tableat, vous acceptez nos Conditions d\'Utilisation et notre Politique de confidentialité.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
