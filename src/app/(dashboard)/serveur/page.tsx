'use client'
import { useState, useTransition } from 'react'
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
    emoji: '🍽️', label: 'Commande prête',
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

export default function ServeurPage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''

  const { orders, loading: loadingOrders }           = useRealtimeOrders(restaurantId)
  const { tables, loading: loadingTables }           = useRealtimeTables(restaurantId)
  const { serverCalls, loading: loadingCalls }       = useRealtimeServerCalls(restaurantId)
  const [isPending, startTransition]                 = useTransition()
  const [dismissed, setDismissed]                    = useState<Set<string>>(new Set())

  const isLoading = loadingRest || loadingOrders || loadingTables || loadingCalls

  // Construit les alertes depuis les vraies données
  const alerts: ServerAlert[] = []

  // 1. Appels serveur (raison = 'call') — priorité absolue
  for (const sc of serverCalls) {
    if (sc.reason === 'call') {
      alerts.push({
        key: `call-${sc.id}`,
        type: 'call',
        table: sc.table_name,
        orderId: '',
        serverCallId: sc.id,
        message: sc.guest_name ? `${sc.guest_name} vous appelle` : 'Le client vous appelle',
        createdAt: sc.created_at,
      })
    }
  }

  // 2. Commandes prêtes (status = 'ready')
  for (const order of orders) {
    if (order.status === 'ready') {
      const itemsSummary = order.items
        .slice(0, 3)
        .map((i) => `${i.dish_name} × ${i.quantity}`)
        .join(', ')
      alerts.push({
        key: `ready-${order.id}`,
        type: 'ready',
        table: order.table_name,
        orderId: order.id,
        message: itemsSummary || '—',
        createdAt: order.created_at,
      })
    }
  }

  // 3. Tables cash à encaisser (depuis server_calls avec reason='payment_cash' OU status table)
  // D'abord les server_calls cash
  for (const sc of serverCalls) {
    if (sc.reason === 'payment_cash') {
      const order = orders.find((o) => o.table_id === sc.table_id)
      alerts.push({
        key: `sc-cash-${sc.id}`,
        type: 'cash',
        table: sc.table_name,
        orderId: order?.id ?? '',
        serverCallId: sc.id,
        message: order ? `Addition : ${formatPrice(order.total_amount)}` : 'Addition en attente',
        createdAt: sc.created_at,
      })
    }
  }

  // Puis les tables cash_a_encaisser sans server_call associé
  for (const table of tables) {
    if (table.status === 'cash_a_encaisser') {
      // Évite le doublon si déjà couvert par un server_call
      const alreadyCovered = serverCalls.some(
        (sc) => sc.reason === 'payment_cash' && sc.table_id === table.id
      )
      if (!alreadyCovered) {
        const order = orders.find((o) => o.table_id === table.id)
        alerts.push({
          key: `cash-${table.id}`,
          type: 'cash',
          table: table.name,
          orderId: order?.id ?? '',
          message: order ? `Addition : ${formatPrice(order.total_amount)}` : 'Addition en attente',
          createdAt: order?.created_at ?? new Date().toISOString(),
        })
      }
    }
  }

  // Trie par date (plus ancien en premier)
  alerts.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  // Filtre les alertes déjà traitées
  const activeAlerts = alerts.filter((a) => !dismissed.has(a.key))

  const handleAction = (alert: ServerAlert) => {
    startTransition(async () => {
      // Si c'est un appel serveur → marquer comme traité dans server_calls
      if (alert.serverCallId) {
        await markServerCallHandledAction(alert.serverCallId)
      }

      if (alert.type === 'ready' && alert.orderId) {
        // Commande prête → marquer comme livrée (status = 'delivered')
        await updateOrderStatusAction(alert.orderId, 'delivered')
      } else if (alert.type === 'cash' && alert.orderId) {
        // Encaissement cash → marque payment_status = 'paid', libère la table
        // Ne change PAS orders.status (pas de valeur 'paid' dans le CHECK constraint)
        await confirmCashPaymentAction(alert.orderId)
      } else if (!alert.serverCallId && !alert.orderId) {
        // Si ni server_call ni ordre → dismiss local
        setDismissed((prev) => new Set([...prev, alert.key]))
      }
    })
  }

  return (
    <div className="flex flex-col min-h-full bg-[#F7F8FA]">

      {/* Header */}
      <div className="bg-white border-b border-[#F7F8FA] px-6 py-5 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-[#111828] text-lg font-bold">Vue Serveur</h1>
          <p className="text-[#99A1AF] text-sm">
            {isLoading ? 'Chargement…' : `${activeAlerts.length} alerte${activeAlerts.length !== 1 ? 's' : ''} en attente`}
          </p>
        </div>
        {!isLoading && activeAlerts.length > 0 && (
          <div className="w-8 h-8 bg-[#C84B31] rounded-full flex items-center justify-center animate-pulse">
            <span className="text-white text-sm font-bold">{activeAlerts.length}</span>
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

        {/* Alertes actives */}
        {!isLoading && activeAlerts.length > 0 && (
          <div className="mb-8">
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3">À traiter</p>
            <div className="flex flex-col gap-3">
              {activeAlerts.map((alert) => {
                const cfg = TYPE_CONFIG[alert.type]
                return (
                  <div key={alert.key} className={cn('bg-white rounded-2xl border-2 p-5 transition-all duration-200', cfg.bg)}>
                    <div className="flex items-start gap-3 mb-4">
                      <span className="text-2xl">{cfg.emoji}</span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-[#111828] font-bold text-base">{alert.table}</p>
                          <span className="text-xs text-[#99A1AF]">{formatTimeAgo(alert.createdAt)}</span>
                        </div>
                        <p className="text-xs font-semibold text-[#C84B31] uppercase tracking-wide mt-0.5">{cfg.label}</p>
                        <p className="text-sm text-[#99A1AF] mt-1">{alert.message}</p>
                      </div>
                    </div>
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
                  </div>
                )
              })}
            </div>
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
