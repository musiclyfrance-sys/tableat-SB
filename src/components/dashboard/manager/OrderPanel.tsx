'use client'
import { cn, formatPrice, formatTimeAgo, ORDER_STATUS } from '@/lib/utils'
import type { Order, OrderItem } from '@/hooks/useRealtimeOrders'
import type { Table } from '@/hooks/useRealtimeTables'

type Props = {
  table: Table | null
  order: Order | null
  onClose: () => void
}

const statusFlow: Order['status'][] = ['pending', 'preparing', 'ready', 'served', 'paid']

function groupByCustomer(items: OrderItem[]): { name: string; items: OrderItem[] }[] {
  const map = new Map<string, OrderItem[]>()
  for (const item of items) {
    const key = item.customer_name ?? 'Commande'
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(item)
  }
  return Array.from(map.entries()).map(([name, items]) => ({ name, items }))
}

export default function OrderPanel({ table, order, onClose }: Props) {
  if (!table) return null

  const groups = order ? groupByCustomer(order.items) : []
  const showPayment = order?.payment_method && (order.status === 'served' || order.status === 'paid')
  const isCashToCollect = order?.payment_method === 'cash' && order.status === 'served'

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
            <p className="text-xs text-[#99A1AF] mt-0.5">{table.capacity} couverts · {table.status === 'libre' ? 'Libre' : 'Occupée'}</p>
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
          {!order ? (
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
            <>
              {/* Barre de statut */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-[#99A1AF] uppercase tracking-wide">Statut</span>
                  <span className="text-xs text-[#99A1AF]">{formatTimeAgo(order.created_at)}</span>
                </div>
                <div className="flex items-center gap-1">
                  {statusFlow.slice(0, 4).map((s, i) => {
                    const currentIdx = statusFlow.indexOf(order.status)
                    const isDone = i <= currentIdx
                    return (
                      <div key={s} className={cn(
                        'flex-1 h-1.5 rounded-full transition-all duration-500',
                        isDone ? 'bg-[#C84B31]' : 'bg-[#F7F8FA]'
                      )} />
                    )
                  })}
                </div>
                <div className={cn(
                  'mt-2 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full',
                  ORDER_STATUS[order.status]?.bg,
                  ORDER_STATUS[order.status]?.color,
                )}>
                  {ORDER_STATUS[order.status]?.label}
                </div>
              </div>

              {/* Plats groupés par client */}
              <div className="mb-5">
                <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-wide mb-3">
                  Commande · {groups.length} client{groups.length > 1 ? 's' : ''}
                </p>
                <div className="flex flex-col gap-4">
                  {groups.map((group, gi) => {
                    const groupTotal = group.items.reduce((s, i) => s + i.unit_price * i.quantity, 0)
                    return (
                      <div key={gi} className="bg-[#F7F8FA] rounded-xl p-3">
                        <div className="flex items-center justify-between mb-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 bg-[#111828] rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-white text-[9px] font-bold">{group.name[0]}</span>
                            </div>
                            <span className="text-xs font-bold text-[#111828]">{group.name}</span>
                          </div>
                          <span className="text-xs font-semibold text-[#99A1AF]">{formatPrice(groupTotal)}</span>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {group.items.map((item) => (
                            <div key={item.id} className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-[#111828]">
                                  <span className="text-[#C84B31] font-bold">×{item.quantity}</span> {item.dish_name}
                                </p>
                                {item.notes && (
                                  <p className="text-xs text-[#99A1AF] italic mt-0.5">📝 {item.notes}</p>
                                )}
                              </div>
                              <span className="text-xs text-[#99A1AF] flex-shrink-0 mt-0.5">
                                {formatPrice(item.unit_price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Total */}
              <div className="border-t border-[#F7F8FA] pt-4 mb-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#111828]">Total</span>
                  <span className="text-lg font-black text-[#111828]">{formatPrice(order.total_amount)}</span>
                </div>
                {showPayment && (
                  <p className="text-xs text-[#99A1AF] mt-1">
                    Paiement choisi : {order.payment_method === 'cash' ? '💵 Cash' : '💳 Carte'}
                  </p>
                )}
              </div>

              {isCashToCollect && (
                <button className="w-full bg-[#C84B31] text-white py-3 rounded-xl text-sm font-semibold hover:bg-[#C84B31]/90 transition-colors mb-2">
                  ✓ Confirmer encaissement cash
                </button>
              )}
              <button className="w-full bg-[#F7F8FA] text-[#111828] py-3 rounded-xl text-sm font-medium hover:bg-[#99A1AF]/10 transition-colors">
                Voir le détail complet
              </button>
            </>
          )}
        </div>
      </div>
    </>
  )
}
