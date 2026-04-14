'use client'
import { useState, useTransition, useEffect } from 'react'
import { cn, formatTimeAgo, formatPrice } from '@/lib/utils'
import { useRestaurant } from '@/hooks/useRestaurant'
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders'
import { useRealtimeTables } from '@/hooks/useRealtimeTables'
import { useRealtimeServerCalls } from '@/hooks/useRealtimeServerCalls'
import { updateOrderStatusAction, confirmCashPaymentAction } from '@/app/(dashboard)/order-actions'
import { markServerCallHandledAction } from '@/app/(dashboard)/serveur/actions'

type AlertType = 'call' | 'ready' | 'cash'

type ServerAlert = {
  key: string
  type: AlertType
  table: string
  orderId: string
  serverCallId?: string
  message: string
  createdAt: string
  dishes?: string[]   // plats détaillés pour les alertes 'ready' et 'cash'
}

const TYPE_CONFIG: Record<AlertType, {
  emoji: string; label: string
  bg: string; btn: string; btnLabel: string
}> = {
  call: {
    emoji: '🔔', label: 'Appel serveur',
    bg: 'bg-amber-500/10 border-amber-400/30',
    btn: 'bg-amber-500 text-white hover:bg-amber-600',
    btnLabel: '✓ Pris en charge',
  },
  ready: {
    emoji: '🍽️', label: 'Commande prête à servir',
    bg: 'bg-green-500/10 border-green-400/20',
    btn: 'bg-green-500 text-white hover:bg-green-600',
    btnLabel: 'Marquer comme servie',
  },
  cash: {
    emoji: '💵', label: 'Cash à encaisser',
    bg: 'bg-[#C84B31]/10 border-[#C84B31]/30',
    btn: 'bg-[#C84B31] text-white hover:bg-[#C84B31]/90',
    btnLabel: '✓ Cash encaissé',
  },
}

type DismissState = {
  takenAt: number    // timestamp
  undone: boolean
}

export default function ServeurPage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''

  const { orders, loading: loadingOrders }     = useRealtimeOrders(restaurantId)
  const { tables, loading: loadingTables }     = useRealtimeTables(restaurantId)
  const { serverCalls, loading: loadingCalls } = useRealtimeServerCalls(restaurantId)
  const [isPending, startTransition]           = useTransition()

  // Map key → timestamp de prise en charge (pour animation + undo)
  const [takenCare, setTakenCare]   = useState<Map<string, DismissState>>(new Map())
  // Keys complètement masquées
  const [dismissed, setDismissed]   = useState<Set<string>>(new Set())
  // Snapshots des alertes en cours de countdown (pour maintenir la carte visible même après suppression du live)
  const [pendingDismissals, setPendingDismissals] = useState<Map<string, ServerAlert>>(new Map())
  // Tick pour forcer re-render pendant le countdown
  const [, setTick] = useState(0)

  // Countdown : retirer les cartes prises en charge après 8 secondes
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now()
      setTakenCare((prev) => {
        let changed = false
        const next = new Map(prev)
        for (const [key, state] of next) {
          if (!state.undone && now - state.takenAt > 8000) {
            next.delete(key)
            setDismissed((d) => new Set([...d, key]))
            setPendingDismissals((pd) => { const n = new Map(pd); n.delete(key); return n })
            changed = true
          }
        }
        return changed ? next : prev
      })
      setTick((t) => t + 1) // re-render pour countdown
    }, 500)
    return () => clearInterval(interval)
  }, [])

  const isLoading = loadingRest || loadingOrders || loadingTables || loadingCalls

  // ── Construction des alertes ─────────────────────────────────────────────

  const alerts: ServerAlert[] = []

  // 1. Appels serveur (reason='call')
  for (const sc of serverCalls) {
    if (sc.reason === 'call') {
      alerts.push({
        key:          `call-${sc.id}`,
        type:         'call',
        table:        sc.table_name,
        orderId:      '',
        serverCallId: sc.id,
        message:      sc.guest_name ? `${sc.guest_name} vous appelle` : 'Le client vous appelle',
        createdAt:    sc.created_at,
      })
    }
  }

  // 2. Commandes prêtes (status='ready') — avec détail des plats
  for (const order of orders) {
    if (order.status === 'ready') {
      const dishes = order.items.map((i) => `×${i.quantity} ${i.dish_name}`)
      alerts.push({
        key:       `ready-${order.id}`,
        type:      'ready',
        table:     order.table_name,
        orderId:   order.id,
        message:   order.guest_name ? `Commande de ${order.guest_name}` : 'Commande prête',
        createdAt: order.created_at,
        dishes,
      })
    }
  }

  // 3. Cash à encaisser — d'abord depuis server_calls
  for (const sc of serverCalls) {
    if (sc.reason === 'payment_cash') {
      const order = orders.find((o) => o.table_id === sc.table_id && o.payment_status === 'pending')
      const dishes = order?.items.map((i) => `×${i.quantity} ${i.dish_name}`) ?? []
      alerts.push({
        key:          `sc-cash-${sc.id}`,
        type:         'cash',
        table:        sc.table_name,
        orderId:      order?.id ?? '',
        serverCallId: sc.id,
        message:      order ? `Addition : ${formatPrice(order.total_amount)}` : 'Addition en attente',
        createdAt:    sc.created_at,
        dishes,
      })
    }
  }

  // 4. Tables cash_a_encaisser sans server_call associé
  for (const table of tables) {
    if (table.status === 'cash_a_encaisser') {
      const alreadyCovered = serverCalls.some(
        (sc) => sc.reason === 'payment_cash' && sc.table_id === table.id
      )
      if (!alreadyCovered) {
        const order = orders.find((o) => o.table_id === table.id && o.payment_status === 'pending')
        const dishes = order?.items.map((i) => `×${i.quantity} ${i.dish_name}`) ?? []
        alerts.push({
          key:       `cash-${table.id}`,
          type:      'cash',
          table:     table.name,
          orderId:   order?.id ?? '',
          message:   order ? `Addition : ${formatPrice(order.total_amount)}` : 'Addition en attente',
          createdAt: order?.created_at ?? new Date().toISOString(),
          dishes,
        })
      }
    }
  }

  // Tri par date (plus ancien en premier)
  alerts.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  // Merge live alerts with pending dismissal snapshots (so countdown cards stay visible)
  const allAlerts = [
    ...alerts,
    ...[...pendingDismissals.values()].filter((pa) => !alerts.some((a) => a.key === pa.key)),
  ]
  const activeAlerts = allAlerts.filter((a) => !dismissed.has(a.key))

  // ── Action principale ────────────────────────────────────────────────────

  const handleAction = (alert: ServerAlert) => {
    // Marque immédiatement comme "pris en charge" (animation + countdown undo 8s)
    setTakenCare((prev) => new Map(prev).set(alert.key, { takenAt: Date.now(), undone: false }))
    setPendingDismissals((prev) => new Map(prev).set(alert.key, alert))

    startTransition(async () => {
      if (alert.serverCallId) {
        await markServerCallHandledAction(alert.serverCallId)
      }
      if (alert.type === 'ready' && alert.orderId) {
        await updateOrderStatusAction(alert.orderId, 'delivered')
      } else if (alert.type === 'cash' && alert.orderId) {
        await confirmCashPaymentAction(alert.orderId)
      }
    })
  }

  const handleUndo = (key: string) => {
    // Annule la prise en charge — le serveur doit re-cliquer
    setTakenCare((prev) => {
      const next = new Map(prev)
      next.set(key, { takenAt: Date.now(), undone: true })
      return next
    })
    // Retire du dismissed si y'a été
    setDismissed((prev) => { const n = new Set(prev); n.delete(key); return n })
    setPendingDismissals((prev) => { const n = new Map(prev); n.delete(key); return n })
    // Nettoie après 500ms
    setTimeout(() => {
      setTakenCare((prev) => { const n = new Map(prev); n.delete(key); return n })
    }, 500)
  }

  return (
    <div className="flex flex-col min-h-full bg-[#F7F8FA]">

      {/* Header */}
      <div className="bg-white border-b border-[#F7F8FA] px-6 py-5 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-[#111828] text-lg font-bold">Vue Serveur</h1>
          <p className="text-[#99A1AF] text-sm">
            {isLoading ? 'Chargement…' : `${activeAlerts.filter(a => !takenCare.has(a.key)).length} alerte${activeAlerts.filter(a => !takenCare.has(a.key)).length !== 1 ? 's' : ''} en attente`}
          </p>
        </div>
        {!isLoading && activeAlerts.filter(a => !takenCare.has(a.key)).length > 0 && (
          <div className="w-8 h-8 bg-[#C84B31] rounded-full flex items-center justify-center animate-pulse">
            <span className="text-white text-sm font-bold">
              {activeAlerts.filter(a => !takenCare.has(a.key)).length}
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">

        {/* Chargement */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <svg className="animate-spin w-6 h-6 text-[#C84B31]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          </div>
        )}

        {/* Alertes */}
        {!isLoading && activeAlerts.length > 0 && (
          <div className="flex flex-col gap-3">
            {activeAlerts.map((alert) => {
              const cfg        = TYPE_CONFIG[alert.type]
              const state      = takenCare.get(alert.key)
              const isTaken    = !!state && !state.undone
              const secondsLeft = isTaken
                ? Math.max(0, Math.ceil((8000 - (Date.now() - (state?.takenAt ?? 0))) / 1000))
                : 0

              return (
                <div
                  key={alert.key}
                  className={cn(
                    'bg-white rounded-2xl border-2 p-5 transition-all duration-300',
                    isTaken
                      ? 'border-green-400/40 bg-green-50/60 scale-[0.985] opacity-75'
                      : cfg.bg
                  )}
                >
                  <div className="flex items-start gap-3 mb-3">
                    <span className="text-2xl">{isTaken ? '✅' : cfg.emoji}</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="text-[#111828] font-bold text-base">{alert.table}</p>
                        <span className="text-xs text-[#99A1AF]">{formatTimeAgo(alert.createdAt)}</span>
                      </div>
                      <p className={cn(
                        'text-xs font-semibold uppercase tracking-wide mt-0.5',
                        isTaken ? 'text-green-600' : 'text-[#C84B31]'
                      )}>
                        {isTaken ? 'Pris en charge ✓' : cfg.label}
                      </p>
                      <p className="text-sm text-[#99A1AF] mt-1">{alert.message}</p>
                    </div>
                  </div>

                  {/* Plats détaillés */}
                  {!isTaken && alert.dishes && alert.dishes.length > 0 && (
                    <div className="mb-3 bg-[#F7F8FA] rounded-xl px-3 py-2.5 flex flex-col gap-1">
                      {alert.dishes.map((d, i) => (
                        <p key={i} className="text-xs text-[#111828] font-medium">{d}</p>
                      ))}
                    </div>
                  )}

                  {/* Bouton action ou Undo */}
                  {isTaken ? (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 py-2.5 rounded-xl bg-green-500/10 text-green-600 text-sm font-semibold text-center">
                        ✓ Pris en charge
                      </div>
                      <button
                        onClick={() => handleUndo(alert.key)}
                        className="px-4 py-2.5 rounded-xl bg-[#F7F8FA] border border-[#99A1AF]/20 text-[#99A1AF] text-xs font-semibold hover:text-[#111828] transition-colors flex items-center gap-1.5"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                        </svg>
                        Annuler ({secondsLeft}s)
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleAction(alert)}
                      disabled={isPending}
                      className={cn(
                        'w-full py-3 rounded-xl text-sm font-semibold transition-all duration-150',
                        cfg.btn,
                        isPending && 'opacity-60 cursor-not-allowed'
                      )}
                    >
                      {cfg.btnLabel}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* État vide */}
        {!isLoading && activeAlerts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-[#111828] font-bold text-lg">Tout est à jour !</p>
            <p className="text-[#99A1AF] text-sm mt-1">Aucune alerte en attente</p>
          </div>
        )}
      </div>
    </div>
  )
}
