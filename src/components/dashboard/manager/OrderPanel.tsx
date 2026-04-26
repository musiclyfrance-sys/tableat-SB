'use client'
import { useState, useTransition } from 'react'
import { cn, formatPrice, formatTimeAgo, ORDER_STATUS } from '@/lib/utils'
import type { Order, OrderItem } from '@/hooks/useRealtimeOrders'
import type { Table } from '@/hooks/useRealtimeTables'
import {
  confirmCashPaymentAction,
  updateOrderStatusAction,
  rejectOrderAction,
  freeTableManuallyAction,
} from '@/app/(dashboard)/order-actions'

type Props = {
  table: Table | null
  orders: Order[]
  onClose: () => void
}

export default function OrderPanel({ table, orders, onClose }: Props) {
  const [isPending, startTransition] = useTransition()
  const [showFreeConfirm, setShowFreeConfirm] = useState(false)
  // Toast de succès après libération manuelle (reste visible 1.8s)
  const [freedToast, setFreedToast] = useState<null | { amount: number }>(null)

  if (!table) return null

  // Total global de la table
  const tableTotal = orders.reduce((s, o) => s + (o.total_amount ?? 0), 0)
  // Une commande est RÉELLEMENT payée si payment_status='paid' OU si tous
  // ses items sont is_paid=true (cas du paiement carte avant livraison :
  // items.is_paid=true mais payment_status reste 'pending' jusqu'à la
  // livraison par la cuisine — voir markItemsPaid).
  const isOrderActuallyPaid = (o: Order) =>
    o.payment_status === 'paid'
    || (o.items.length > 0 && o.items.every((i) => i.is_paid))
  // Total impayé (pour l'alerte de libération de table) : uniquement ce qui
  // n'a réellement pas été encaissé.
  // En cas de paiement partiel par carte (split bill), on ne compte que les
  // items NON payés — sinon on surestime l'impayé en comptant aussi les plats
  // déjà encaissés via carte.
  const unpaidTotal = orders.reduce((s, o) => {
    if (isOrderActuallyPaid(o)) return s
    const unpaidItemsSum = (o.items ?? [])
      .filter((i) => !i.is_paid)
      .reduce((ss, i) => ss + i.unit_price * i.quantity, 0)
    return s + (unpaidItemsSum > 0 ? unpaidItemsSum : (o.total_amount ?? 0))
  }, 0)
  // Commande la plus récente (pour l'affichage du statut en header)
  const latestOrder = orders[0] ?? null
  // Commandes cash à encaisser
  const cashOrders = orders.filter(
    (o) => o.payment_method === 'cash' && o.payment_status === 'pending' && o.status === 'delivered'
  )

  const statusFlow: Order['status'][] = ['pending', 'confirmed', 'preparing', 'ready', 'delivered']

  return (
    <>
      {/* Backdrop mobile uniquement */}
      <div
        className="fixed inset-0 z-30 bg-black/50 md:hidden"
        onClick={onClose}
      />

      {/* Panel : fixé fullscreen sur mobile, sidebar sur desktop */}
      <div className={cn(
        'fixed inset-x-0 bottom-0 z-40 bg-white flex flex-col rounded-t-2xl shadow-2xl',
        'md:relative md:inset-auto md:z-auto md:w-80 md:flex-shrink-0 md:rounded-none md:border-l md:border-[#F7F8FA] md:h-full md:shadow-none',
        'max-h-[90dvh] md:max-h-none'
      )}>

        {/* Header */}
        <div className="px-6 py-5 border-b border-[#F7F8FA] flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-base font-bold text-[#111828]">{table.name}</h2>
            <p className="text-xs text-[#99A1AF] mt-0.5">
              {orders.length === 0
                ? 'Libre'
                : `${orders.length} commande${orders.length > 1 ? 's' : ''} · ${formatPrice(tableTotal)}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10 transition-colors"
          >
            <svg className="w-3.5 h-3.5 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Contenu scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <div className="w-12 h-12 bg-[#F7F8FA] rounded-full flex items-center justify-center mb-3">
                <svg className="w-6 h-6 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <p className="text-sm text-[#99A1AF]">Aucune commande active</p>
              <p className="text-xs text-[#99A1AF]/60 mt-1">La table est libre</p>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {orders.map((order, idx) => {
                const currentIdx = statusFlow.indexOf(order.status)
                // Bouton "Cash encaissé" visible dès que la table attend du cash,
                // même si la cuisine prépare encore (scénario S7 : client paye avant
                // d'être servi). confirmCashPaymentAction gère les deux cas.
                const isCashPending = order.payment_method === 'cash'
                  && order.payment_status === 'pending'

                // Paiement partiel par carte : des items sont is_paid=true
                // MAIS pas tous → payment_method reste null côté order (markItemsPaid
                // ne flippe payment_method='card' que quand tout est payé).
                // Sans ce calcul, le manager voit "En préparation" sans savoir qu'une
                // partie a déjà été payée par split bill (feedback Yassir 24 avril 2026).
                const paidItemsCount = order.items.filter((i) => i.is_paid).length
                const totalItemsCount = order.items.length
                const hasPartialCardPayment =
                  !order.payment_method
                  && paidItemsCount > 0
                  && paidItemsCount < totalItemsCount
                // Les noms des payeurs (split bill par carte) — pour afficher "par Yassir, Ami"
                const cardPayers = Array.from(new Set(
                  order.items
                    .filter((i) => i.is_paid && i.paid_by)
                    .map((i) => i.paid_by as string)
                ))
                // Total déjà encaissé via split bill carte
                const paidAmount = order.items
                  .filter((i) => i.is_paid)
                  .reduce((s, i) => s + i.unit_price * i.quantity, 0)

                return (
                  <div key={order.id} className={cn(
                    'rounded-2xl border p-4',
                    isCashPending ? 'border-[#C84B31]/30 bg-[#C84B31]/5' : 'border-[#F7F8FA] bg-[#F7F8FA]/50'
                  )}>
                    {/* En-tête commande */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {/* Avatar client */}
                        {order.guest_name ? (
                          <div className="w-7 h-7 bg-[#111828] rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-white text-[10px] font-bold">
                              {order.guest_name[0]?.toUpperCase()}
                            </span>
                          </div>
                        ) : (
                          <div className="w-7 h-7 bg-[#99A1AF]/20 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-[#99A1AF] text-[10px] font-bold">#</span>
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-bold text-[#111828]">
                            {order.guest_name ?? `Commande ${idx + 1}`}
                          </p>
                          {order.guest_email && (
                            <p className="text-[10px] text-[#99A1AF] truncate max-w-[140px]">{order.guest_email}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-[#99A1AF]">{formatTimeAgo(order.created_at)}</span>
                    </div>

                    {/* Barre de statut */}
                    <div className="mb-3">
                      <div className="flex items-center gap-1 mb-1.5">
                        {statusFlow.slice(0, 4).map((s, i) => (
                          <div key={s} className={cn(
                            'flex-1 h-1 rounded-full transition-all duration-500',
                            i <= currentIdx ? (isCashPending ? 'bg-[#C84B31]' : 'bg-[#C84B31]') : 'bg-[#E5E7EB]'
                          )} />
                        ))}
                      </div>
                      {/* Badge statut : pour cash en attente, afficher "Cash à encaisser" */}
                      {isCashPending ? (
                        <div className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#C84B31]/15 text-[#C84B31]">
                          💵 Cash à encaisser
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <div className={cn(
                            'inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full',
                            ORDER_STATUS[order.status]?.bg,
                            ORDER_STATUS[order.status]?.color,
                          )}>
                            {ORDER_STATUS[order.status]?.label}
                          </div>
                          {/* Indicateur paiement : carte déjà encaissée — TOUS les items sont payés */}
                          {order.payment_method === 'card' && (
                            <div
                              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200"
                              title={cardPayers.length > 0 ? `Payé par ${cardPayers.join(', ')}` : undefined}
                            >
                              ✅ 💳 Payé par carte
                              {cardPayers.length > 0 && ` · ${cardPayers.join(', ')}`}
                            </div>
                          )}
                          {/* Indicateur paiement partiel carte : certains items payés, pas tous.
                              Ex : client a split bill et ne payé que son plat — le reste est à encaisser. */}
                          {hasPartialCardPayment && (
                            <div
                              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200"
                              title={cardPayers.length > 0 ? `Payé par ${cardPayers.join(', ')}` : undefined}
                            >
                              💳 Payé partiellement · {paidItemsCount}/{totalItemsCount} plats
                              {cardPayers.length > 0 && ` · ${cardPayers.join(', ')}`}
                            </div>
                          )}
                          {/* Indicateur paiement : cash déjà encaissé mais cuisine prépare */}
                          {order.payment_method === 'cash' && order.payment_status === 'pending' && order.status !== 'delivered' && (
                            <div className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200">
                              ✅ 💵 Cash encaissé
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Plats */}
                    <div className="flex flex-col gap-1.5 mb-3">
                      {order.items.length === 0 ? (
                        <p className="text-xs text-[#99A1AF] italic">Aucun plat chargé</p>
                      ) : (
                        order.items.map((item) => (
                          <div key={item.id} className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className={cn(
                                'text-sm text-[#111828]',
                                item.is_paid && 'line-through text-[#99A1AF]'
                              )}>
                                <span className={cn(
                                  'font-bold',
                                  item.is_paid ? 'text-[#99A1AF]' : 'text-[#C84B31]'
                                )}>×{item.quantity}</span>{' '}
                                {item.dish_name}
                              </p>
                              {/* Mini badge "✓ Payé par X" à côté du plat quand split bill carte */}
                              {item.is_paid && (
                                <p className="text-[10px] font-semibold text-green-700 mt-0.5">
                                  ✓ Payé{item.paid_by ? ` par ${item.paid_by}` : ''}
                                </p>
                              )}
                              {/* Cash en attente : le client a déclaré qu'il payera en cash
                                  (markItemsForCashPending). Item pas encore is_paid : on attend
                                  que le manager clique "Cash encaissé" pour finaliser. */}
                              {!item.is_paid && item.paid_by && (
                                <p className="text-[10px] font-semibold text-[#C84B31] mt-0.5">
                                  💵 {item.paid_by} attend de payer cash
                                </p>
                              )}
                              {/* Modifiers (migration 011) — affichés juste sous le plat */}
                              {item.modifiers.length > 0 && (
                                <ul className="mt-0.5 flex flex-col gap-0.5">
                                  {item.modifiers.map((m, idx) => (
                                    <li
                                      key={`${item.id}-mod-${idx}`}
                                      className="text-[11px] text-[#99A1AF] leading-tight pl-3"
                                    >
                                      ↳ <span className="font-medium text-[#6B7280]">{m.group_name} :</span>{' '}
                                      {m.option_name}
                                      {m.price_delta !== 0 && (
                                        <span className={cn(
                                          'ml-1 font-semibold',
                                          m.price_delta > 0 ? 'text-[#C84B31]' : 'text-green-600'
                                        )}>
                                          ({m.price_delta > 0 ? '+' : ''}{formatPrice(m.price_delta)})
                                        </span>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {item.notes && (
                                <p className="text-xs text-[#99A1AF] italic mt-0.5">📝 {item.notes}</p>
                              )}
                            </div>
                            <span className={cn(
                              'text-xs flex-shrink-0 mt-0.5',
                              item.is_paid ? 'text-[#99A1AF] line-through' : 'text-[#99A1AF]'
                            )}>
                              {formatPrice(item.unit_price * item.quantity)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Sous-total commande */}
                    <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2">
                      <span className="text-xs font-semibold text-[#99A1AF]">Sous-total</span>
                      <span className="text-sm font-black text-[#111828]">{formatPrice(order.total_amount)}</span>
                    </div>

                    {/* Détail paiement partiel : ce qui a été encaissé + reste à encaisser */}
                    {hasPartialCardPayment && (
                      <div className="mt-2 text-[11px] flex items-center justify-between gap-2">
                        <span className="text-green-700 font-semibold">
                          ✓ Payé carte : {formatPrice(paidAmount)}
                        </span>
                        <span className="text-[#C84B31] font-semibold">
                          Reste : {formatPrice(order.total_amount - paidAmount)}
                        </span>
                      </div>
                    )}

                    {/* Boutons Accepter / Refuser pour les commandes en attente de validation */}
                    {order.status === 'pending' && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          disabled={isPending}
                          onClick={() => startTransition(async () => {
                            await updateOrderStatusAction(order.id, 'confirmed')
                          })}
                          className="py-2.5 rounded-xl text-sm font-semibold bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                          </svg>
                          Accepter
                        </button>
                        <button
                          disabled={isPending}
                          onClick={() => {
                            if (confirm('Refuser cette commande ? Elle sera supprimée définitivement.')) {
                              startTransition(async () => {
                                await rejectOrderAction(order.id)
                              })
                            }
                          }}
                          className="py-2.5 rounded-xl text-sm font-semibold bg-white border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                          Refuser
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Total global si plusieurs commandes */}
              {orders.length > 1 && (
                <div className="border-t border-[#F7F8FA] pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#111828]">Total table</span>
                    <span className="text-lg font-black text-[#111828]">{formatPrice(tableTotal)}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer : actions niveau TABLE (cash encaissé + libérer) */}
        {table.status !== 'libre' && (
          <div className="px-6 py-4 border-t border-[#F7F8FA] flex-shrink-0 flex flex-col gap-2">

            {/* Bouton CASH ENCAISSÉ niveau table — apparaît dès qu'il reste à payer.
                confirmCashPaymentAction agit au niveau TABLE :
                - encaisse tous les items non payés (sans réécraser les paiements carte déjà faits)
                - préserve les paid_by déjà attribués (split bill cash) → badges "✓ Payé par X"
                - ferme les sessions actives (les clients voient "Paiement confirmé") */}
            {unpaidTotal > 0 && orders.length > 0 && (
              <button
                disabled={isPending}
                onClick={() => startTransition(async () => {
                  // n'importe quel orderId de la table fonctionne : l'action gère niveau table
                  await confirmCashPaymentAction(orders[0].id)
                  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                    try { navigator.vibrate?.(20) } catch {}
                  }
                })}
                className="w-full py-3 rounded-xl text-sm font-bold bg-[#C84B31] text-white hover:bg-[#C84B31]/90 disabled:opacity-50 transition-colors shadow-sm"
              >
                {isPending ? '…' : `✓ Cash encaissé — ${formatPrice(unpaidTotal)}`}
              </button>
            )}

            {/* Libérer la table — option secondaire (perte si addition non réglée) */}
            <button
              disabled={isPending}
              onClick={() => {
                if (unpaidTotal > 0) {
                  setShowFreeConfirm(true)
                } else {
                  startTransition(async () => {
                    const res = await freeTableManuallyAction(table.id)
                    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                      try { navigator.vibrate?.(20) } catch {}
                    }
                    setFreedToast({ amount: res?.unpaidAmount ?? 0 })
                    setTimeout(() => { setFreedToast(null); onClose() }, 1600)
                  })
                }
              }}
              className="w-full py-2.5 rounded-xl text-sm font-semibold border-2 border-[#99A1AF]/20 text-[#99A1AF] hover:border-[#99A1AF]/40 hover:text-[#111828] hover:bg-[#F7F8FA] disabled:opacity-50 transition-colors"
            >
              Libérer la table
            </button>
          </div>
        )}
      </div>

      {/* Toast de succès après libération — animation fade + slide via inline style */}
      {freedToast && (
        <div
          className="fixed top-4 left-1/2 z-[70] pointer-events-none"
          style={{
            transform: 'translateX(-50%)',
            animation: 'toastSlide 220ms ease-out',
          }}
        >
          <div className="bg-[#111828] text-white rounded-2xl shadow-2xl px-5 py-3.5 flex items-center gap-3 min-w-[260px]">
            <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold">Table libérée</p>
              {freedToast.amount > 0 ? (
                <p className="text-[11px] text-white/60 mt-0.5">
                  {formatPrice(freedToast.amount)} enregistrés en perte
                </p>
              ) : (
                <p className="text-[11px] text-white/60 mt-0.5">
                  Une nouvelle session peut démarrer
                </p>
              )}
            </div>
          </div>
          <style jsx>{`
            @keyframes toastSlide {
              from { opacity: 0; transform: translate(-50%, -8px); }
              to   { opacity: 1; transform: translate(-50%, 0); }
            }
          `}</style>
        </div>
      )}

      {/* Modal de confirmation : addition non réglée */}
      {showFreeConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setShowFreeConfirm(false)}
          />
          <div className="relative bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="text-center mb-5">
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-7 h-7 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-[#111828]">Addition non réglée</h3>
              <p className="text-3xl font-black text-red-600 mt-3">{formatPrice(unpaidTotal)}</p>
              <p className="text-sm text-[#99A1AF] mt-3 leading-relaxed">
                Libérer la table quand même ? Les commandes impayées seront enregistrées comme perte.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowFreeConfirm(false)}
                className="flex-1 py-3 rounded-xl text-sm font-semibold border border-[#E5E7EB] text-[#111828] hover:bg-[#F7F8FA] transition-colors"
              >
                Annuler
              </button>
              <button
                disabled={isPending}
                onClick={() => startTransition(async () => {
                  const res = await freeTableManuallyAction(table.id)
                  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                    try { navigator.vibrate?.(30) } catch {}
                  }
                  setShowFreeConfirm(false)
                  setFreedToast({ amount: res?.unpaidAmount ?? 0 })
                  setTimeout(() => { setFreedToast(null); onClose() }, 1600)
                })}
                className="flex-1 py-3 rounded-xl text-sm font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {isPending ? '…' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
