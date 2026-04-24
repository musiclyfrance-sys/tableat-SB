'use client'
import { useState, useMemo, useEffect } from 'react'
import { cn, formatTimeAgo } from '@/lib/utils'
import { useRestaurant } from '@/hooks/useRestaurant'
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders'
import { useDishCategoryMap } from '@/hooks/useDishCategoryMap'
import { useRealtimeTables } from '@/hooks/useRealtimeTables'
import { updateOrderItemStatusAction } from '@/app/(dashboard)/order-actions'
import TableFilterBar from '@/components/dashboard/serveur/TableFilterBar'

/**
 * Vue Cuisine — refonte avril 2026 v2 (20+ tables simultanées).
 *
 * Trois modes d'affichage togglables (persistés localStorage par device) :
 *   - 'table'    : 1 carte par table (défaut, bon jusqu'à ~12 tables)
 *   - 'section'  : 1 carte par catégorie menu (entrées, plats, desserts…)
 *                  → permet au chef de batcher la prépa par section
 *   - 'priority' : liste flat triée par urgence (rush mode)
 *
 * Chaque mode partage :
 *   - Même source : useRealtimeOrders (items confirmed|preparing|ready)
 *   - Filtre multi-tables (réutilise TableFilterBar de la vue serveur)
 *   - Bouton par plat qui avance le statut via updateOrderItemStatusAction
 *
 * Le statut 'ready' reste "attente serveur" (bouton désactivé).
 */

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
    ctaBg: 'bg-green-500/10 text-green-400/60 cursor-default border border-green-400/20',
    ctaLabel: 'Attente serveur',
    nextStatus: null,
  },
}

const isKitchenItem = (s: string): s is KitchenItemStatus =>
  s === 'confirmed' || s === 'preparing' || s === 'ready'

// Rang d'urgence pour tri interne
const STATUS_RANK: Record<KitchenItemStatus, number> = {
  confirmed: 0, preparing: 1, ready: 2,
}

type KitchenItemModifier = {
  groupName: string
  optionName: string
}

// Un plat à afficher dans une carte / groupe / liste
type KitchenItem = {
  orderId:        string
  itemId:         string
  tableId:        string
  tableName:      string
  dishId:         string | null
  dishName:       string
  quantity:       number
  notes:          string | null
  status:         KitchenItemStatus
  orderCreatedAt: string
  modifiers:      KitchenItemModifier[]
  categoryId:     string | null
  categoryName:   string
  categoryOrder:  number
}

type Bucket = {
  id:              string
  title:           string
  subtitle?:       string
  oldestCreatedAt: string
  items:           KitchenItem[]
}

type ViewMode = 'table' | 'section' | 'priority'

const VIEW_MODE_LS_KEY     = 'tableat_cuisine_view_mode_v1'
const TABLE_FILTER_LS_KEY  = 'tableat_cuisine_table_filter_v1'

// ── Sub-component : carte d'un item (réutilisée par les 3 modes) ────────────
function ItemRow({
  item, onAdvance, showTableTag,
}: {
  item: KitchenItem
  onAdvance: (itemId: string, nextStatus: 'preparing' | 'ready') => void
  showTableTag?: boolean
}) {
  const cfg = ITEM_STATUS_CONFIG[item.status]
  return (
    <div className={cn('rounded-lg border px-3 py-2.5 transition-colors', cfg.rowBg)}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          {showTableTag && (
            <p className="text-[10px] font-bold text-[#99A1AF] uppercase tracking-wider mb-0.5">
              {item.tableName}
            </p>
          )}
          <p className="text-white text-sm font-semibold leading-tight">
            <span className="text-[#C84B31]">×{item.quantity}</span>{' '}
            {item.dishName}
          </p>
          {item.modifiers.length > 0 && (
            <ul className="mt-1 flex flex-col gap-0.5">
              {item.modifiers.map((m, idx) => (
                <li key={`${item.itemId}-mod-${idx}`} className="text-[#D1D5DB] text-xs leading-tight">
                  <span className="text-[#99A1AF]">↳ {m.groupName} :</span>{' '}
                  <span className="font-medium">{m.optionName}</span>
                </li>
              ))}
            </ul>
          )}
          {item.notes && (
            <p className="text-[#99A1AF] text-xs italic mt-1">📝 {item.notes}</p>
          )}
          <span className={cn(
            'inline-flex items-center mt-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wide',
            cfg.badge,
          )}>
            {cfg.label}
          </span>
        </div>

        {cfg.nextStatus ? (
          <button
            onClick={() => onAdvance(item.itemId, cfg.nextStatus as 'preparing' | 'ready')}
            className={cn(
              'shrink-0 px-3 py-2 rounded-lg text-xs font-bold transition-all duration-150 min-w-[84px] active:scale-[0.96]',
              cfg.ctaBg,
            )}
          >
            {cfg.ctaLabel}
          </button>
        ) : (
          <div className={cn(
            'shrink-0 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 min-w-[84px] justify-center',
            cfg.ctaBg,
          )}>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
            {cfg.ctaLabel}
          </div>
        )}
      </div>
    </div>
  )
}

export default function CuisinePage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''
  const { orders, loading: loadingOrders } = useRealtimeOrders(restaurantId)
  const { tables, loading: loadingTables } = useRealtimeTables(restaurantId)
  const { map: dishCatMap, loading: loadingCat } = useDishCategoryMap(restaurantId)
  // Optimistic update : quand le chef clique "Démarrer" / "Prête", on flippe
  // le statut localement IMMÉDIATEMENT, sans attendre le serveur. L'entrée
  // reste dans la map jusqu'à ce que realtime remonte le même statut depuis
  // la base (ou qu'une erreur API nous fasse rollback).
  const [optimistic, setOptimistic] = useState<Map<string, KitchenItemStatus>>(new Map())

  // Nettoyage : quand realtime nous remonte un statut qui matche l'optimistic
  // (ou qui est plus avancé), on vide l'entrée. Évite un retour arrière visuel
  // si le serveur prend 2s à répondre.
  useEffect(() => {
    setOptimistic((prev) => {
      if (prev.size === 0) return prev
      let changed = false
      const next = new Map(prev)
      for (const order of orders) {
        for (const item of order.items) {
          const opt = next.get(item.id)
          if (!opt) continue
          if (!isKitchenItem(item.status)) {
            // le plat a quitté le scope cuisine (delivered/cancelled) → on nettoie
            next.delete(item.id); changed = true; continue
          }
          if (STATUS_RANK[item.status] >= STATUS_RANK[opt]) {
            next.delete(item.id); changed = true
          }
        }
      }
      return changed ? next : prev
    })
  }, [orders])

  // ── Mode d'affichage (persist localStorage) ─────────────────────────────
  const [viewMode, setViewMode] = useState<ViewMode>('table')
  useEffect(() => {
    try {
      const raw = localStorage.getItem(VIEW_MODE_LS_KEY)
      if (raw === 'table' || raw === 'section' || raw === 'priority') {
        setViewMode(raw)
      }
    } catch { /* ignore */ }
  }, [])
  const handleModeChange = (m: ViewMode) => {
    setViewMode(m)
    try { localStorage.setItem(VIEW_MODE_LS_KEY, m) } catch {}
  }

  // ── Filtre tables (persist localStorage) ────────────────────────────────
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([])
  useEffect(() => {
    try {
      const raw = localStorage.getItem(TABLE_FILTER_LS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setSelectedTableIds(parsed.filter((x) => typeof x === 'string'))
      }
    } catch { /* ignore */ }
  }, [])
  const handleTableFilterChange = (ids: string[]) => {
    setSelectedTableIds(ids)
    try { localStorage.setItem(TABLE_FILTER_LS_KEY, JSON.stringify(ids)) } catch {}
  }
  // Nettoyage si une table a été supprimée
  useEffect(() => {
    if (selectedTableIds.length === 0 || tables.length === 0) return
    const known = new Set(tables.map((t) => t.id))
    const cleaned = selectedTableIds.filter((id) => known.has(id))
    if (cleaned.length !== selectedTableIds.length) handleTableFilterChange(cleaned)
  }, [tables]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Plats à préparer (aplatis, enrichis avec la catégorie) ──────────────
  // Le statut affiché = optimistic (si présent) sinon truth de la base.
  const allItems: KitchenItem[] = useMemo(() => {
    const out: KitchenItem[] = []
    for (const order of orders) {
      // Filtre tables : vide = toutes
      if (selectedTableIds.length > 0 && !selectedTableIds.includes(order.table_id)) continue
      for (const item of order.items) {
        const effectiveStatus = optimistic.get(item.id) ?? item.status
        if (!isKitchenItem(effectiveStatus)) continue
        const cat = item.dish_id ? dishCatMap.get(item.dish_id) : undefined
        out.push({
          orderId:        order.id,
          itemId:         item.id,
          tableId:        order.table_id,
          tableName:      order.table_name,
          dishId:         item.dish_id,
          dishName:       item.dish_name,
          quantity:       item.quantity,
          notes:          item.notes,
          status:         effectiveStatus,
          orderCreatedAt: order.created_at,
          modifiers:      (item.modifiers ?? []).map((m) => ({
            groupName:  m.group_name,
            optionName: m.option_name,
          })),
          categoryId:     cat?.categoryId ?? null,
          categoryName:   cat?.categoryName ?? 'Autres',
          categoryOrder:  cat?.categoryOrder ?? 9999,
        })
      }
    }
    return out
  }, [orders, dishCatMap, selectedTableIds, optimistic])

  // ── Buckets selon le mode ───────────────────────────────────────────────
  const buckets: Bucket[] = useMemo(() => {
    if (viewMode === 'priority') {
      // Pas de bucket — une seule liste flat
      const flat = allItems.slice().sort((a, b) => {
        const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status]
        if (rankDiff !== 0) return rankDiff
        return new Date(a.orderCreatedAt).getTime() - new Date(b.orderCreatedAt).getTime()
      })
      if (flat.length === 0) return []
      return [{
        id:              'priority',
        title:           'Priorité',
        subtitle:        'Plus urgent en haut',
        oldestCreatedAt: flat[0].orderCreatedAt,
        items:           flat,
      }]
    }

    // Mode 'table' ou 'section' — on bucketise
    const map = new Map<string, Bucket>()
    const isTableMode = viewMode === 'table'
    for (const it of allItems) {
      const key = isTableMode ? it.tableId : (it.categoryId ?? '__no_cat__')
      let b = map.get(key)
      if (!b) {
        b = {
          id:              key,
          title:           isTableMode ? it.tableName : it.categoryName,
          oldestCreatedAt: it.orderCreatedAt,
          items:           [],
        }
        map.set(key, b)
      }
      if (new Date(it.orderCreatedAt) < new Date(b.oldestCreatedAt)) {
        b.oldestCreatedAt = it.orderCreatedAt
      }
      b.items.push(it)
    }

    const result = Array.from(map.values())
    // Tri interne de chaque bucket : urgence puis ancienneté
    for (const b of result) {
      b.items.sort((a, c) => {
        const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[c.status]
        if (rankDiff !== 0) return rankDiff
        return new Date(a.orderCreatedAt).getTime() - new Date(c.orderCreatedAt).getTime()
      })
    }

    // Tri inter-bucket
    if (isTableMode) {
      result.sort((a, b) => new Date(a.oldestCreatedAt).getTime() - new Date(b.oldestCreatedAt).getTime())
    } else {
      // mode section : ordre du menu (display_order), "Autres" à la fin
      result.sort((a, b) => {
        const ao = a.items[0]?.categoryOrder ?? 9999
        const bo = b.items[0]?.categoryOrder ?? 9999
        if (ao !== bo) return ao - bo
        return a.title.localeCompare(b.title)
      })
    }
    return result
  }, [allItems, viewMode])

  // Compteurs globaux
  const totalConfirmed = allItems.filter((i) => i.status === 'confirmed').length
  const totalPreparing = allItems.filter((i) => i.status === 'preparing').length
  const totalReady     = allItems.filter((i) => i.status === 'ready').length
  const totalToDo      = totalConfirmed + totalPreparing

  const handleAdvance = (itemId: string, nextStatus: 'preparing' | 'ready') => {
    // 1) Flip local IMMÉDIAT — UI réactive en 0ms
    setOptimistic((prev) => new Map(prev).set(itemId, nextStatus))
    // 2) Fire-and-forget côté serveur — rollback si ça échoue
    updateOrderItemStatusAction(itemId, nextStatus).catch((err) => {
      console.error('cuisine.handleAdvance:', err)
      setOptimistic((prev) => {
        const next = new Map(prev); next.delete(itemId); return next
      })
    })
  }

  const isLoading = loadingRest || loadingOrders || loadingTables || loadingCat

  // ── Rendu ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col min-h-full bg-[#0F1520]">
      {/* Header */}
      <div className="px-4 md:px-8 py-4 md:py-5 border-b border-white/8">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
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

          {!isLoading && allItems.length > 0 && (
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

        {/* Toggle mode + filtre tables — ligne dédiée */}
        {!isLoading && (
          <div className="flex items-center gap-3 flex-wrap">
            <div className="inline-flex rounded-xl bg-white/5 p-1 text-xs font-semibold">
              {(['table', 'section', 'priority'] as ViewMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => handleModeChange(m)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg transition-all',
                    viewMode === m
                      ? 'bg-white text-[#111828]'
                      : 'text-white/60 hover:text-white',
                  )}
                >
                  {m === 'table' ? 'Par table' : m === 'section' ? 'Par section' : 'Priorité'}
                </button>
              ))}
            </div>

            {tables.length > 0 && (
              <TableFilterBar
                tables={tables.map((t) => ({ id: t.id, name: t.name }))}
                selectedIds={selectedTableIds}
                onChange={handleTableFilterChange}
                theme="dark"
              />
            )}
          </div>
        )}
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

      {/* Empty */}
      {!isLoading && buckets.length === 0 && (
        <div className="flex flex-col items-center justify-center flex-1 text-center px-8">
          <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-white font-semibold">
            {selectedTableIds.length > 0 ? 'Rien sur vos tables filtrées' : 'Aucun plat en attente'}
          </p>
          <p className="text-[#99A1AF] text-sm mt-1">
            {selectedTableIds.length > 0
              ? <>Désélectionnez le filtre pour voir toutes les tables.</>
              : 'Les nouvelles commandes apparaîtront ici automatiquement'}
          </p>
        </div>
      )}

      {/* Buckets */}
      {!isLoading && buckets.length > 0 && (
        <div
          className={cn(
            'flex-1 p-4 md:p-6 gap-4 items-start overflow-y-auto auto-rows-min',
            viewMode === 'priority'
              ? 'flex flex-col max-w-2xl mx-auto w-full'
              : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
          )}
        >
          {buckets.map((bucket, idx) => {
            const ageMin = Math.floor((Date.now() - new Date(bucket.oldestCreatedAt).getTime()) / 60000)
            const hasPrepOrConf = bucket.items.some((i) => i.status === 'confirmed' || i.status === 'preparing')
            const isUrgent = hasPrepOrConf && ageMin >= 15
            const isPriority = idx === 0 && hasPrepOrConf && viewMode !== 'priority'

            return (
              <div
                key={bucket.id}
                className={cn(
                  'rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition-all duration-300',
                  isUrgent && 'ring-2 ring-red-500/50',
                )}
              >
                {/* Header bucket */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-white text-xl font-black">{bucket.title}</span>
                    {isPriority && (
                      <span className="text-[9px] font-bold bg-white/10 text-white px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                        Priorité
                      </span>
                    )}
                    {bucket.subtitle && (
                      <span className="text-[10px] text-[#99A1AF]">{bucket.subtitle}</span>
                    )}
                  </div>
                  <span className={cn(
                    'text-xs font-medium',
                    isUrgent ? 'text-red-400 animate-pulse' : 'text-[#99A1AF]',
                  )}>
                    {isUrgent && '⚠️ '}
                    {formatTimeAgo(bucket.oldestCreatedAt)}
                  </span>
                </div>

                {/* Items */}
                <div className="flex flex-col gap-2">
                  {bucket.items.map((it) => (
                    <ItemRow
                      key={it.itemId}
                      item={it}
                      onAdvance={handleAdvance}
                      // En mode section ou priorité : on affiche la table pour que le chef sache où apporter
                      showTableTag={viewMode !== 'table'}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
