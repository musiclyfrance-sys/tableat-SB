'use client'
import { useState, useEffect } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { createClient } from '@/lib/supabase/client'
import { getTableOrders, markItemsPaid, type OrderWithItems } from '@/lib/supabase/queries'
import { closeSessionAction } from '@/app/(dashboard)/order-actions'

// V1 : paiement carte uniquement côté client.
// Le pourboire se donne au serveur en cash directement (hors paiement app).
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
  const [loading, setLoading] = useState(false)
  // En mode "select" : set des item IDs que JE veux payer
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set())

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

  const tableTotal = [...allUnpaidItems, ...allPaidItems]
    .reduce((s, i) => s + i.dish_price * i.quantity, 0)
  const unpaidTotal = allUnpaidItems.reduce((s, i) => s + i.dish_price * i.quantity, 0)

  const mySubtotal = splitMode === 'all'
    ? unpaidTotal
    : allUnpaidItems
        .filter((i) => selectedItemIds.has(i.id))
        .reduce((s, i) => s + i.dish_price * i.quantity, 0)

  // Pas de tip intégré : le pourboire se donne directement au serveur en cash
  const grandTotal = mySubtotal

  const canPay = grandTotal > 0

  const toggleItem = (itemId: string) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev)
      next.has(itemId) ? next.delete(itemId) : next.add(itemId)
      return next
    })
  }

  // ── Listener : session fermée EXTÉRIEUREMENT ──────────────────────────────
  // Ex : manager libère la table manuellement, manager confirme un cash
  // encaissé à part, ou un compagnon de table paie toute l'addition.
  // → on redirige le client vers le tracking ou la confirmation.
  useEffect(() => {
    if (!sessionId) return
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
  }, [sessionId, onConfirm])

  // ── Paiement carte uniquement ────────────────────────────────────────────
  // V1 : cash non dispo dans l'app (pourboire donné au serveur en cash direct).
  const handlePay = async () => {
    if (!canPay || loading) return
    setLoading(true)
    try {
      if (splitMode === 'all') {
        for (const order of orders) {
          const unpaidInOrder = (order.order_items as any[]).filter((i) => !i.is_paid)
          if (unpaidInOrder.length === 0) continue
          await markItemsPaid({
            itemIds:       unpaidInOrder.map((i) => i.id),
            paidBy:        customerEmail || customerName,
            orderId:       order.id,
            tipAmount:     0,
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
            tipAmount:     0,
            paymentMethod: 'card',
          })
        }
      }
      // Fermer la session + libérer la table
      await closeSessionAction(sessionId, tableId)
      const allServed = orders.every((o) => (o as any).status === 'delivered')
      onConfirm(allServed)
    } catch (err) {
      console.error('Erreur paiement:', err)
    } finally {
      setLoading(false)
    }
  }

  // ── Écran "Addition réglée !" — quelqu'un d'autre a tout payé ──────────────
  // Visible quand le client ouvre le PaymentView et que tous les items
  // sont déjà is_paid=true (payé par carte par un compagnon de table).
  if (orders.length > 0 && allUnpaidItems.length === 0) {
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
        <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(17,24,40,0.06)] overflow-hidden">
          <div className="px-4 pt-4 pb-2">
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3">
              {label('Commandes de la table', 'طلبات الطاولة', 'Table orders')}
            </p>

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
                      {(order.order_items as any[]).map((item) => (
                        <div key={item.id} className={cn(
                          'flex items-center gap-3 py-1.5',
                          item.is_paid && 'opacity-40'
                        )}>
                          {/* Checkbox en mode select (uniquement pour les items non payés) */}
                          {splitMode === 'select' && !item.is_paid && (
                            <button
                              onClick={() => toggleItem(item.id)}
                              className={cn(
                                'w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all',
                                selectedItemIds.has(item.id)
                                  ? 'bg-[#C84B31] border-[#C84B31]'
                                  : 'border-[#99A1AF]/40'
                              )}
                            >
                              {selectedItemIds.has(item.id) && (
                                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </button>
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
                        </div>
                      ))}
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
                onClick={() => { setSplitMode('select'); setSelectedItemIds(new Set()) }}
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
                  {label('Je sélectionne ci-dessus', 'أختار من الأعلى', 'I select above')}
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

        {/* ── Info pourboire : hors paiement, direct au serveur ── */}
        {orders.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-start gap-3">
            <span className="text-xl flex-shrink-0">💡</span>
            <div>
              <p className="text-sm font-bold text-amber-900 mb-0.5">
                {label('Un pourboire ?', 'إكرامية ؟', 'A tip?')}
              </p>
              <p className="text-xs text-amber-800/80 leading-relaxed">
                {label(
                  "Si vous avez apprécié le service, remettez le montant de votre choix directement au serveur en cash à la fin du repas. Merci pour lui 🙏",
                  'إذا أعجبتك الخدمة، يمكنك إعطاء النادل المبلغ الذي تختاره نقداً مباشرة في نهاية الوجبة. شكراً له 🙏',
                  'If you enjoyed the service, hand any amount directly to the waiter in cash at the end of the meal. They’ll appreciate it 🙏'
                )}
              </p>
            </div>
          </div>
        )}

        {/* ── CTA paiement carte ── */}
        {orders.length > 0 && (
          <div className="mt-2">
            <div className="bg-white rounded-2xl px-5 py-4 mb-3 flex items-center justify-between shadow-[0_2px_12px_rgba(17,24,40,0.06)]">
              <span className="text-sm font-semibold text-[#99A1AF]">
                {label('Total à payer', 'المبلغ الإجمالي', 'Total to pay')}
              </span>
              <span className="text-2xl font-black text-[#111828]">{formatPrice(grandTotal)}</span>
            </div>

            <button
              onClick={handlePay}
              disabled={loading || !canPay}
              className={cn(
                'w-full py-4 rounded-2xl font-bold text-base shadow-xl active:scale-[0.98] transition-all',
                'flex items-center justify-center gap-2',
                'bg-[#C84B31] text-white shadow-[#C84B31]/30',
                (!canPay || loading) && 'opacity-40'
              )}
            >
              {loading ? (
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                  {label('Payer par carte', 'ادفع بالبطاقة', 'Pay by card')} — {formatPrice(grandTotal)}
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
