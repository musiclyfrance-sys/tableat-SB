'use client'
import { useState, useEffect } from 'react'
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
  dishes?: string[]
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

// Map key → { alert: snapshot, takenAt: timestamp }
// L'action serveur s'exécute APRÈS 8s — pas avant.
// "Annuler" supprime juste l'entrée → l'alerte réapparaît instantanément.
type PendingEntry = { alert: ServerAlert; takenAt: number }

export default function ServeurPage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''

  const { orders, loading: loadingOrders }     = useRealtimeOrders(restaurantId)
  const { tables, loading: loadingTables }     = useRealtimeTables(restaurantId)
  const { serverCalls, loading: loadingCalls } = useRealtimeServerCalls(restaurantId)

  // Map key → entrée en attente (countdown actif, action pas encore exécutée)
  const [pending, setPending]   = useState<Map<string, PendingEntry>>(new Map())
  // Keys définitivement masquées (action exécutée)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  // Tick pour forcer re-render toutes les 500ms (countdown)
  const [, setTick] = useState(0)

  // ── Restauration depuis localStorage au montage ──────────────────────────
  // Si l'utilisateur quitte la page pendant un countdown, on reprend ici.
  // Les entrées déjà expirées (> 8s) exécutent l'action immédiatement.
  useEffect(() => {
    const STORAGE_KEY = 'tableat_serveur_pending'
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return
    try {
      const entries: Array<[string, PendingEntry]> = JSON.parse(saved)
      const now  = Date.now()
      const valid: Array<[string, PendingEntry]> = []

      for (const [key, { alert, takenAt }] of entries) {
        if (now - takenAt >= 8000) {
          // Expiré pendant l'absence → exécuter l'action maintenant
          if (alert.serverCallId) markServerCallHandledAction(alert.serverCallId).catch(console.error)
          if (alert.type === 'ready' && alert.orderId) updateOrderStatusAction(alert.orderId, 'delivered').catch(console.error)
          else if (alert.type === 'cash' && alert.orderId) confirmCashPaymentAction(alert.orderId).catch(console.error)
          setDismissed((d) => new Set([...d, key]))
        } else {
          valid.push([key, { alert, takenAt }])
        }
      }

      if (valid.length > 0) setPending(new Map(valid))
      localStorage.setItem(STORAGE_KEY, JSON.stringify(valid))
    } catch {}
  }, []) // mount uniquement

  // ── Persistance dans localStorage à chaque changement de pending ─────────
  useEffect(() => {
    const STORAGE_KEY = 'tableat_serveur_pending'
    const entries = [...pending.entries()]
    if (entries.length === 0) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  }, [pending])

  // Countdown : après 8s → exécuter l'action + masquer la carte
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now()
      setPending((prev) => {
        let changed = false
        const next = new Map(prev)
        for (const [key, { alert, takenAt }] of next) {
          if (now - takenAt > 8000) {
            // ── Exécuter l'action serveur maintenant ──
            if (alert.serverCallId) {
              markServerCallHandledAction(alert.serverCallId).catch(console.error)
            }
            if (alert.type === 'ready' && alert.orderId) {
              updateOrderStatusAction(alert.orderId, 'delivered').catch(console.error)
            } else if (alert.type === 'cash' && alert.orderId) {
              confirmCashPaymentAction(alert.orderId).catch(console.error)
            }
            next.delete(key)
            setDismissed((d) => new Set([...d, key]))
            changed = true
          }
        }
        return changed ? next : prev
      })
      setTick((t) => t + 1)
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

  // 2. Commandes prêtes (status='ready')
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

  // 3. Cash à encaisser — depuis server_calls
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

  alerts.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  // Fusionner les alertes live avec les snapshots en countdown
  // (garantit que la carte reste visible même si le realtime supprime la donnée avant 8s)
  const pendingSnapshots = [...pending.values()].map(({ alert }) => alert)
  const allAlerts = [
    ...alerts,
    ...pendingSnapshots.filter((pa) => !alerts.some((a) => a.key === pa.key)),
  ]
  const activeAlerts = allAlerts.filter((a) => !dismissed.has(a.key))

  // Alertes sans countdown actif (vraiment en attente d'action)
  const waitingCount = activeAlerts.filter((a) => !pending.has(a.key)).length

  // ── Clic action — démarre le countdown, N'exécute PAS l'action tout de suite ──
  const handleAction = (alert: ServerAlert) => {
    setPending((prev) => new Map(prev).set(alert.key, { alert, takenAt: Date.now() }))
  }

  // ── Annuler — supprime le countdown, remet le bouton, aucune action exécutée ──
  const handleUndo = (key: string) => {
    setPending((prev) => { const n = new Map(prev); n.delete(key); return n })
  }

  return (
    <div className="flex flex-col min-h-full bg-[#F7F8FA]">

      {/* Header */}
      <div className="bg-white border-b border-[#F7F8FA] px-6 py-5 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-[#111828] text-lg font-bold">Vue Serveur</h1>
          <p className="text-[#99A1AF] text-sm">
            {isLoading ? 'Chargement…' : `${waitingCount} alerte${waitingCount !== 1 ? 's' : ''} en attente`}
          </p>
        </div>
        {!isLoading && waitingCount > 0 && (
          <div className="w-8 h-8 bg-[#C84B31] rounded-full flex items-center justify-center animate-pulse">
            <span className="text-white text-sm font-bold">{waitingCount}</span>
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
              const cfg         = TYPE_CONFIG[alert.type]
              const entry       = pending.get(alert.key)
              const isTaken     = !!entry
              const secondsLeft = isTaken
                ? Math.max(0, Math.ceil((8000 - (Date.now() - entry.takenAt)) / 1000))
                : 0

              return (
                <div
                  key={alert.key}
                  className={cn(
                    'bg-white rounded-2xl border-2 p-5 transition-all duration-300',
                    isTaken
                      ? 'border-green-400/40 bg-green-50/60 scale-[0.985] opacity-80'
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
                        {isTaken ? `Confirmé dans ${secondsLeft}s…` : cfg.label}
                      </p>
                      <p className="text-sm text-[#99A1AF] mt-1">{alert.message}</p>
                    </div>
                  </div>

                  {/* Plats détaillés */}
                  {alert.dishes && alert.dishes.length > 0 && (
                    <div className="mb-3 bg-[#F7F8FA] rounded-xl px-3 py-2.5 flex flex-col gap-1">
                      {alert.dishes.map((d, i) => (
                        <p key={i} className="text-xs text-[#111828] font-medium">{d}</p>
                      ))}
                    </div>
                  )}

                  {/* Bouton action ou Undo */}
                  {isTaken ? (
                    <div className="flex items-center gap-2">
                      {/* Barre de progression 8s */}
                      <div className="flex-1 relative">
                        <div className="h-10 rounded-xl bg-green-500/10 overflow-hidden">
                          <div
                            className="h-full bg-green-400/30 transition-all duration-500"
                            style={{ width: `${((8 - secondsLeft) / 8) * 100}%` }}
                          />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-green-700 text-sm font-semibold">✓ Pris en charge</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleUndo(alert.key)}
                        className="px-4 py-2.5 rounded-xl bg-[#F7F8FA] border border-[#99A1AF]/20 text-[#99A1AF] text-xs font-semibold hover:text-[#111828] hover:bg-[#99A1AF]/10 transition-colors flex items-center gap-1.5 flex-shrink-0"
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
                      className={cn(
                        'w-full py-3 rounded-xl text-sm font-semibold transition-all duration-150',
                        cfg.btn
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
