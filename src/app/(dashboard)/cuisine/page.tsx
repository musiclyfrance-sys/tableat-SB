'use client'
import { useState, useTransition } from 'react'
import { cn, formatTimeAgo } from '@/lib/utils'
import { useRestaurant } from '@/hooks/useRestaurant'
import { useRealtimeOrders, type Order } from '@/hooks/useRealtimeOrders'
import { updateOrderStatusAction } from '@/app/(dashboard)/order-actions'

type KitchenStatus = 'confirmed' | 'preparing' | 'ready'

const STATUS_CONFIG = {
  confirmed: {
    label: 'À préparer',
    labelShort: 'À préparer',
    bg: 'bg-blue-500/10 border-blue-400/30',
    badge: 'bg-blue-400/20 text-blue-400',
    sectionColor: 'text-blue-400',
    btn: 'bg-[#111828] text-white hover:bg-[#111828]/80',
    btnLabel: 'Démarrer la préparation',
    nextStatus: 'preparing' as const,
    anchorId: 'section-confirmed',
  },
  preparing: {
    label: 'En préparation',
    labelShort: 'En préparation',
    bg: 'bg-orange-400/10 border-orange-400/30',
    badge: 'bg-orange-400/20 text-orange-400',
    sectionColor: 'text-orange-400',
    btn: 'bg-green-500 text-white hover:bg-green-600',
    btnLabel: '✓ Marquer comme prête',
    nextStatus: 'ready' as const,
    anchorId: 'section-preparing',
  },
  ready: {
    label: 'Prêtes à servir',
    labelShort: 'Prête',
    bg: 'bg-green-500/10 border-green-400/30',
    badge: 'bg-green-400/20 text-green-400',
    sectionColor: 'text-green-400',
    // La cuisine ne livre pas — elle marque "prête" et alerte le serveur
    // Le bouton est désactivé (lecture seule) pour la colonne 'ready'
    btn: 'bg-green-500/10 border border-green-400/20 text-green-400/60 cursor-default',
    btnLabel: '✓ Prête — en attente du serveur',
    nextStatus: 'ready' as const, // pas utilisé pour 'ready' (bouton désactivé)
    anchorId: 'section-ready',
  },
}

const KITCHEN_STATUSES: KitchenStatus[] = ['confirmed', 'preparing', 'ready']

export default function CuisinePage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''
  const { orders, loading: loadingOrders } = useRealtimeOrders(restaurantId)
  const [isPending, startTransition] = useTransition()

  // Filtre uniquement les commandes à traiter en cuisine (pas served ni paid)
  const kitchenOrders = orders.filter((o) =>
    (KITCHEN_STATUSES as string[]).includes(o.status)
  )

  const byStatus = (s: KitchenStatus) =>
    kitchenOrders
      .filter((o) => o.status === s)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  const handleAdvance = (order: Order, nextStatus: 'preparing' | 'ready') => {
    startTransition(async () => {
      await updateOrderStatusAction(order.id, nextStatus)
    })
  }

  const isLoading = loadingRest || loadingOrders

  return (
    <div className="flex flex-col min-h-full bg-[#0F1520]">

      {/* Header */}
      <div className="px-4 md:px-8 py-4 md:py-5 border-b border-white/8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-white text-lg font-bold">Vue Cuisine</h1>
            <p className="text-[#99A1AF] text-sm mt-0.5">
              {isLoading
                ? 'Chargement…'
                : `${kitchenOrders.filter(o => o.status !== 'ready').length} commandes à préparer`}
            </p>
          </div>

          {!isLoading && (
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {KITCHEN_STATUSES.map((s) => (
                <a
                  key={s}
                  href={`#${STATUS_CONFIG[s].anchorId}`}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-80',
                    STATUS_CONFIG[s].badge
                  )}
                >
                  <span className="font-black">{byStatus(s).length}</span>
                  <span>{STATUS_CONFIG[s].labelShort}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center flex-1">
          <svg className="animate-spin w-8 h-8 text-[#C84B31]" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
        </div>
      )}

      {/* Aucune commande */}
      {!isLoading && kitchenOrders.length === 0 && (
        <div className="flex flex-col items-center justify-center flex-1 text-center px-8">
          <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-white font-semibold">Aucune commande en attente</p>
          <p className="text-[#99A1AF] text-sm mt-1">Les nouvelles commandes apparaîtront ici automatiquement</p>
        </div>
      )}

      {/* Colonnes */}
      {!isLoading && kitchenOrders.length > 0 && (
        <div className="flex-1 p-4 md:p-6 flex flex-col md:grid md:grid-cols-3 gap-6 md:gap-4 items-start overflow-y-auto">
          {KITCHEN_STATUSES.map((col) => (
            <div key={col} id={STATUS_CONFIG[col].anchorId} className="scroll-mt-4 w-full">
              {/* Titre de section */}
              <div className="flex items-center justify-between mb-3 px-1">
                <p className={cn('text-xs font-bold uppercase tracking-widest', STATUS_CONFIG[col].sectionColor)}>
                  {STATUS_CONFIG[col].label}
                </p>
                <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full', STATUS_CONFIG[col].badge)}>
                  {byStatus(col).length}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {byStatus(col).map((order, rankIdx) => {
                  const ageMin = Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000)
                  const isUrgent = order.status === 'preparing' && ageMin >= 20
                  const isFirst = rankIdx === 0 && order.status !== 'ready'
                  const cfg = STATUS_CONFIG[col]

                  return (
                    <div
                      key={order.id}
                      className={cn(
                        'rounded-2xl border p-4 transition-all duration-300',
                        cfg.bg,
                        isUrgent && 'ring-2 ring-red-500/50'
                      )}
                    >
                      {/* Entête */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-white text-xl font-black">{order.table_name}</span>
                          {isFirst && (
                            <span className="text-[9px] font-bold bg-white/10 text-white px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                              Priorité
                            </span>
                          )}
                        </div>
                        <span className={cn('text-xs font-medium', isUrgent ? 'text-red-400 animate-pulse' : 'text-[#99A1AF]')}>
                          {isUrgent && '⚠️ '}{formatTimeAgo(order.created_at)}
                        </span>
                      </div>

                      {/* Plats */}
                      <div className="flex flex-col gap-2 mb-4">
                        {order.items.map((item, i) => (
                          <div key={i} className="bg-white/5 rounded-lg px-3 py-2">
                            <p className="text-white text-sm font-semibold">
                              <span className="text-[#C84B31]">×{item.quantity}</span> {item.dish_name}
                            </p>
                            {item.notes && (
                              <p className="text-[#99A1AF] text-xs italic mt-0.5">📝 {item.notes}</p>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Bouton action */}
                      {col !== 'ready' && (
                        <button
                          onClick={() => handleAdvance(order, cfg.nextStatus)}
                          disabled={isPending}
                          className={cn(
                            'w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-150',
                            cfg.btn,
                            isPending && 'opacity-60 cursor-not-allowed'
                          )}
                        >
                          {cfg.btnLabel}
                        </button>
                      )}

                      {col === 'ready' && (
                        /* La cuisine a fait son travail — le serveur prend le relais.
                           Ce bouton est en lecture seule (informe le cuisinier, pas d'action). */
                        <div
                          className={cn(
                            'w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2',
                            cfg.btn
                          )}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                          </svg>
                          {cfg.btnLabel}
                        </div>
                      )}
                    </div>
                  )
                })}

                {byStatus(col).length === 0 && (
                  <div className="rounded-2xl border border-white/5 border-dashed p-6 text-center">
                    <p className="text-[#99A1AF]/40 text-sm">Aucune commande</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
