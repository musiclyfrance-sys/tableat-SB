'use client'
import { useState, useTransition, useMemo } from 'react'
import { cn, formatTimeAgo } from '@/lib/utils'
import { useRestaurant } from '@/hooks/useRestaurant'
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders'
import { updateOrderItemStatusAction } from '@/app/(dashboard)/order-actions'

/**
 * Vue Cuisine — refonte avril 2026 (migration 010, règle C).
 *
 * Avant : 3 colonnes (confirmed / preparing / ready) de commandes entières.
 *         Le chef togglait le statut d'une commande d'un coup.
 * Après : 1 carte par TABLE. À l'intérieur, chaque plat a son propre statut.
 *         L'entrée peut passer en "prête" pendant que le plat reste "en prépa".
 *
 * Source de vérité : order_items.status (nouvelle colonne). Le trigger DB
 * recalcule orders.status = min(items.status), donc tout le reste de l'app
 * (tracking client, serveur, dashboard manager) continue à voir des statuts
 * agrégés cohérents et historiques.
 */

// Statuts visibles en cuisine : tout ce qui n'est pas encore livré
type KitchenItemStatus = 'confirmed' | 'preparing' | 'ready'

const ITEM_STATUS_CONFIG: Record<
  KitchenItemStatus,
  {
    label: string
    cardAccent: string
    badge: string
    rowBg: string
    ctaBg: string
    ctaLabel: string
    nextStatus: 'preparing' | 'ready' | null
  }
> = {
  confirmed: {
    label: 'À préparer',
    cardAccent: 'text-blue-400',
    badge: 'bg-blue-400/20 text-blue-400',
    rowBg: 'bg-blue-500/8 border-blue-400/20',
    ctaBg: 'bg-[#111828] text-white hover:bg-[#111828]/80',
    ctaLabel: 'Démarrer',
    nextStatus: 'preparing',
  },
  preparing: {
    label: 'En prépa',
    cardAccent: 'text-orange-400',
    badge: 'bg-orange-400/20 text-orange-400',
    rowBg: 'bg-orange-400/8 border-orange-400/25',
    ctaBg: 'bg-green-500 text-white hover:bg-green-600',
    ctaLabel: 'Prête',
    nextStatus: 'ready',
  },
  ready: {
    label: 'Prête',
    cardAccent: 'text-green-400',
    badge: 'bg-green-400/20 text-green-400',
    rowBg: 'bg-green-500/8 border-green-400/25',
    // Bouton désactivé — c'est le serveur qui délivre, pas la cuisine
    ctaBg: 'bg-green-500/10 text-green-400/60 cursor-default border border-green-400/20',
    ctaLabel: '✓ Attente serveur',
    nextStatus: null,
  },
}

// Helper : statut item qui compte pour la cuisine (on ignore 'delivered' et 'pending')
const isKitchenItem = (s: string): s is KitchenItemStatus =>
  s === 'confirmed' || s === 'preparing' || s === 'ready'

// Pour le classement d'urgence : plus le statut est "en retard", plus on priorise
const STATUS_RANK: Record<KitchenItemStatus, number> = {
  confirmed: 0, // pas démarré — à traiter le plus tôt
  preparing: 1, // en cours
  ready: 2,     // déjà fait
}

type KitchenItemModifier = {
  groupName: string
  optionName: string
}

type TableBucket = {
  tableId: string
  tableName: string
  oldestCreatedAt: string
  items: Array<{
    orderId: string
    itemId: string
    dishName: string
    quantity: number
    notes: string | null
    status: KitchenItemStatus
    orderCreatedAt: string
    /**
     * Choix de personnalisation du client (migration 011).
     * Affichés sous le nom du plat pour que la cuisine sache exactement
     * quoi préparer : "Entrecôte — Cuisson : Saignant · Accompagnement : Frites".
     * Le prix n'intéresse pas la cuisine, donc omis.
     */
    modifiers: KitchenItemModifier[]
  }>
}

export default function CuisinePage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''
  const { orders, loading: loadingOrders } = useRealtimeOrders(restaurantId)
  const [isPending, startTransition] = useTransition()
  const [pendingItemId, setPendingItemId] = useState<string | null>(null)

  // Regroupe les items par table. Un item = un plat à cuisiner.
  // On ignore les plats déjà 'delivered' (pris par le serveur) et 'pending'
  // (commande pas encore validée par le client).
  const tableBuckets: TableBucket[] = useMemo(() => {
    const map = new Map<string, TableBucket>()
    for (const order of orders) {
      for (const item of order.items) {
        if (!isKitchenItem(item.status)) continue
        let bucket = map.get(order.table_id)
        if (!bucket) {
          bucket = {
            tableId: order.table_id,
            tableName: order.table_name,
            oldestCreatedAt: order.created_at,
            items: [],
          }
          map.set(order.table_id, bucket)
        }
        if (new Date(order.created_at) < new Date(bucket.oldestCreatedAt)) {
          bucket.oldestCreatedAt = order.created_at
        }
        bucket.items.push({
          orderId: order.id,
          itemId: item.id,
          dishName: item.dish_name,
          quantity: item.quantity,
          notes: item.notes,
          status: item.status,
          orderCreatedAt: order.created_at,
          modifiers: (item.modifiers ?? []).map((m) => ({
            groupName: m.group_name,
            optionName: m.option_name,
          })),
        })
      }
    }
    // Tri interne de chaque bucket : confirmed d'abord (le plus urgent),
    // puis preparing, puis ready. À statut égal, le plus ancien passe devant.
    const buckets = Array.from(map.values())
    for (const b of buckets) {
      b.items.sort((a, b) => {
        const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status]
        if (rankDiff !== 0) return rankDiff
        return new Date(a.orderCreatedAt).getTime() - new Date(b.orderCreatedAt).getTime()
      })
    }
    // Tri global des tables : la plus ancienne commande en haut
    buckets.sort(
      (a, b) => new Date(a.oldestCreatedAt).getTime() - new Date(b.oldestCreatedAt).getTime()
    )
    return buckets
  }, [orders])

  // Stats pour le header
  const totalToDo = tableBuckets.reduce(
    (s, b) => s + b.items.filter((i) => i.status === 'confirmed' || i.status === 'preparing').length,
    0
  )
  const totalReady = tableBuckets.reduce(
    (s, b) => s + b.items.filter((i) => i.status === 'ready').length,
    0
  )
  const totalConfirmed = tableBuckets.reduce(
    (s, b) => s + b.items.filter((i) => i.status === 'confirmed').length,
    0
  )
  const totalPreparing = tableBuckets.reduce(
    (s, b) => s + b.items.filter((i) => i.status === 'preparing').length,
    0
  )

  const handleAdvanceItem = (itemId: string, nextStatus: 'preparing' | 'ready') => {
    setPendingItemId(itemId)
    startTransition(async () => {
      await updateOrderItemStatusAction(itemId, nextStatus)
      setPendingItemId(null)
    })
  }

  const isLoading = loadingRest || loadingOrders

  return (
    <div className="flex flex-col min-h-full bg-[#0F1520]">
      {/* Header */}
      <div className="px-4 md:px-8 py-4 md:py-5 border-b border-white/8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-white text-lg font-bold">Vue Cuisine</h1>
            <p className="text-[#99A1AF] text-sm mt-0.5">
              {isLoading
                ? 'Chargement…'
                : totalToDo === 0
                ? 'Aucun plat à préparer'
                : `${totalToDo} plat${totalToDo > 1 ? 's' : ''} à préparer`}
            </p>
          </div>

          {!isLoading && tableBuckets.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap justify-end">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-400/20 text-blue-400">
                <span className="font-black">{totalConfirmed}</span>
                <span>à préparer</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-400/20 text-orange-400">
                <span className="font-black">{totalPreparing}</span>
                <span>en prépa</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-400/20 text-green-400">
                <span className="font-black">{totalReady}</span>
                <span>prête{totalReady > 1 ? 's' : ''}</span>
              </div>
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

      {/* Aucun plat à préparer */}
      {!isLoading && tableBuckets.length === 0 && (
        <div className="flex flex-col items-center justify-center flex-1 text-center px-8">
          <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-white font-semibold">Aucun plat en attente</p>
          <p className="text-[#99A1AF] text-sm mt-1">Les nouvelles commandes apparaîtront ici automatiquement</p>
        </div>
      )}

      {/* Cartes par table */}
      {!isLoading && tableBuckets.length > 0 && (
        <div className="flex-1 p-4 md:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start overflow-y-auto auto-rows-min">
          {tableBuckets.map((bucket, idx) => {
            const ageMin = Math.floor(
              (Date.now() - new Date(bucket.oldestCreatedAt).getTime()) / 60000
            )
            const hasPrepOrConf = bucket.items.some(
              (i) => i.status === 'confirmed' || i.status === 'preparing'
            )
            const isUrgent = hasPrepOrConf && ageMin >= 20
            const isPriority = idx === 0 && hasPrepOrConf

            return (
              <div
                key={bucket.tableId}
                className={cn(
                  'rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition-all duration-300',
                  isUrgent && 'ring-2 ring-red-500/50'
                )}
              >
                {/* Entête carte : table + âge */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-white text-xl font-black">{bucket.tableName}</span>
                    {isPriority && (
                      <span className="text-[9px] font-bold bg-white/10 text-white px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                        Priorité
                      </span>
                    )}
                  </div>
                  <span
                    className={cn(
                      'text-xs font-medium',
                      isUrgent ? 'text-red-400 animate-pulse' : 'text-[#99A1AF]'
                    )}
                  >
                    {isUrgent && '⚠️ '}
                    {formatTimeAgo(bucket.oldestCreatedAt)}
                  </span>
                </div>

                {/* Liste des plats — chacun avec son propre statut + bouton */}
                <div className="flex flex-col gap-2">
                  {bucket.items.map((it) => {
                    const cfg = ITEM_STATUS_CONFIG[it.status]
                    const isRowBusy = pendingItemId === it.itemId
                    return (
                      <div
                        key={it.itemId}
                        className={cn(
                          'rounded-lg border px-3 py-2.5 transition-colors',
                          cfg.rowBg
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-white text-sm font-semibold leading-tight">
                              <span className="text-[#C84B31]">×{it.quantity}</span>{' '}
                              {it.dishName}
                            </p>
                            {it.modifiers.length > 0 && (
                              <ul className="mt-1 flex flex-col gap-0.5">
                                {it.modifiers.map((m, idx) => (
                                  <li
                                    key={`${it.itemId}-mod-${idx}`}
                                    className="text-[#D1D5DB] text-xs leading-tight"
                                  >
                                    <span className="text-[#99A1AF]">↳ {m.groupName} :</span>{' '}
                                    <span className="font-medium">{m.optionName}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                            {it.notes && (
                              <p className="text-[#99A1AF] text-xs italic mt-1">
                                📝 {it.notes}
                              </p>
                            )}
                            <span
                              className={cn(
                                'inline-flex items-center mt-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wide',
                                cfg.badge
                              )}
                            >
                              {cfg.label}
                            </span>
                          </div>

                          {/* Bouton action (désactivé si 'ready') */}
                          {cfg.nextStatus ? (
                            <button
                              onClick={() =>
                                handleAdvanceItem(it.itemId, cfg.nextStatus as 'preparing' | 'ready')
                              }
                              disabled={isPending && isRowBusy}
                              className={cn(
                                'shrink-0 px-3 py-2 rounded-lg text-xs font-bold transition-all duration-150 min-w-[84px]',
                                cfg.ctaBg,
                                isPending && isRowBusy && 'opacity-60 cursor-not-allowed'
                              )}
                            >
                              {cfg.ctaLabel}
                            </button>
                          ) : (
                            <div
                              className={cn(
                                'shrink-0 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 min-w-[84px] justify-center',
                                cfg.ctaBg
                              )}
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                              {cfg.ctaLabel}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
