'use client'
import { useState, useEffect } from 'react'
import { cn, formatTimeAgo, formatPrice } from '@/lib/utils'
import { useRestaurant } from '@/hooks/useRestaurant'
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders'
import { useRealtimeTables } from '@/hooks/useRealtimeTables'
import { useRealtimeServerCalls } from '@/hooks/useRealtimeServerCalls'
import { useServeurCountdown, type ServerAlert } from '@/contexts/ServeurCountdownContext'

// ─ Les alertes 'cash' sont désormais en lecture seule côté Serveur ─
// Depuis avril 2026 (retour terrain), c'est UNIQUEMENT le manager qui
// confirme l'encaissement cash depuis le plan de salle (OrderPanel).
// La Vue Serveur affiche l'info pour que le serveur sache où aller apporter
// l'addition au client, mais ne propose plus de bouton "Cash encaissé".
const TYPE_CONFIG: Record<ServerAlert['type'], {
  emoji: string; label: string
  bg: string; btn: string; btnLabel: string
  readOnly?: boolean  // true = pas de bouton d'action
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
    btn: '',
    btnLabel: '',
    readOnly: true,
  },
}

export default function ServeurPage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''

  const { orders, loading: loadingOrders }     = useRealtimeOrders(restaurantId)
  const { tables, loading: loadingTables }     = useRealtimeTables(restaurantId)
  const { serverCalls, loading: loadingCalls } = useRealtimeServerCalls(restaurantId)

  // Countdown géré par le contexte partagé (survit à la navigation)
  const { pending, dismissed, handleAction, handleUndo } = useServeurCountdown()

  // Tick local pour rafraîchir l'affichage du countdown toutes les 500ms
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 500)
    return () => clearInterval(id)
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

  // 2. Plats prêts — par plat (migration 010).
  //    Une alerte par commande, mais on ne liste QUE les plats effectivement
  //    en status='ready' (pas encore livrés, pas encore terminés par la cuisine).
  //    Tant qu'au moins un plat d'une commande est prêt, la table reste visible.
  //    Quand le serveur valide, seuls ces plats-là passent en 'delivered' —
  //    les autres restent en cuisine si la prépa continue.
  for (const order of orders) {
    const readyItems = order.items.filter((i) => i.status === 'ready')
    if (readyItems.length === 0) continue
    const dishes  = readyItems.map((i) => `×${i.quantity} ${i.dish_name}`)
    const dishLines = readyItems.map((i) => ({
      label: `×${i.quantity} ${i.dish_name}`,
      modifiers: (i.modifiers ?? []).map((m) => `${m.group_name} : ${m.option_name}`),
    }))
    const itemIds = readyItems.map((i) => i.id)
    const hasMoreInKitchen = order.items.some(
      (i) => i.status === 'confirmed' || i.status === 'preparing'
    )
    alerts.push({
      key:       `ready-${order.id}`,
      type:      'ready',
      table:     order.table_name,
      orderId:   order.id,
      itemIds,
      message:   hasMoreInKitchen
        ? `${readyItems.length} plat${readyItems.length > 1 ? 's' : ''} prêt${readyItems.length > 1 ? 's' : ''} · reste en cuisine`
        : (order.guest_name ? `Commande de ${order.guest_name}` : 'Commande prête'),
      createdAt: order.created_at,
      dishes,
      dishLines,
    })
  }

  // 3. Cash à encaisser — depuis server_calls
  // On prend TOUTES les commandes de la table, puis on ne garde que les
  // PLATS non encore payés (au niveau plat, pas commande). Si un plat a
  // déjà été réglé par carte, il ne doit plus apparaître dans le cash.
  for (const sc of serverCalls) {
    if (sc.reason === 'payment_cash') {
      const tableOrders = orders.filter((o) => o.table_id === sc.table_id && o.payment_status === 'pending')
      const unpaidItems = tableOrders.flatMap((o) => o.items.filter((i) => !i.is_paid))
      const allDishes   = unpaidItems.map((i) => `×${i.quantity} ${i.dish_name}`)
      const allDishLines = unpaidItems.map((i) => ({
        label: `×${i.quantity} ${i.dish_name}`,
        modifiers: (i.modifiers ?? []).map((m) => `${m.group_name} : ${m.option_name}`),
      }))
      const totalAmount = unpaidItems.reduce((s, i) => s + i.quantity * i.unit_price, 0)
      const firstId     = tableOrders[0]?.id ?? ''
      alerts.push({
        key:          `sc-cash-${sc.id}`,
        type:         'cash',
        table:        sc.table_name,
        orderId:      firstId,
        serverCallId: sc.id,
        message:      unpaidItems.length > 0 ? `Addition : ${formatPrice(totalAmount)}` : 'Addition en attente',
        createdAt:    sc.created_at,
        dishes:       allDishes,
        dishLines:    allDishLines,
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
        const tableOrders = orders.filter((o) => o.table_id === table.id && o.payment_status === 'pending')
        const unpaidItems = tableOrders.flatMap((o) => o.items.filter((i) => !i.is_paid))
        const allDishes   = unpaidItems.map((i) => `×${i.quantity} ${i.dish_name}`)
        const allDishLines = unpaidItems.map((i) => ({
          label: `×${i.quantity} ${i.dish_name}`,
          modifiers: (i.modifiers ?? []).map((m) => `${m.group_name} : ${m.option_name}`),
        }))
        const totalAmount = unpaidItems.reduce((s, i) => s + i.quantity * i.unit_price, 0)
        const firstId     = tableOrders[0]?.id ?? ''
        alerts.push({
          key:       `cash-${table.id}`,
          type:      'cash',
          table:     table.name,
          orderId:   firstId,
          message:   unpaidItems.length > 0 ? `Addition : ${formatPrice(totalAmount)}` : 'Addition en attente',
          createdAt: tableOrders[0]?.created_at ?? new Date().toISOString(),
          dishes:    allDishes,
          dishLines: allDishLines,
        })
      }
    }
  }

  alerts.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  // Fusionner les alertes live avec les snapshots en countdown
  const pendingSnapshots = [...pending.values()].map(({ alert }) => alert)
  const allAlerts = [
    ...alerts,
    ...pendingSnapshots.filter((pa) => !alerts.some((a) => a.key === pa.key)),
  ]
  const activeAlerts = allAlerts.filter((a) => !dismissed.has(a.key))

  // Alertes sans countdown actif (vraiment en attente d'action)
  const waitingCount = activeAlerts.filter((a) => !pending.has(a.key)).length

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

                  {/* Plats détaillés — format riche (migration 011) ou legacy texte */}
                  {alert.dishLines && alert.dishLines.length > 0 ? (
                    <div className="mb-3 bg-[#F7F8FA] rounded-xl px-3 py-2.5 flex flex-col gap-1.5">
                      {alert.dishLines.map((line, i) => (
                        <div key={i} className="flex flex-col">
                          <p className="text-xs text-[#111828] font-medium">{line.label}</p>
                          {line.modifiers.length > 0 && (
                            <ul className="mt-0.5 flex flex-col gap-0.5">
                              {line.modifiers.map((m, j) => (
                                <li key={j} className="text-[11px] text-[#99A1AF] leading-tight pl-3">
                                  ↳ {m}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : alert.dishes && alert.dishes.length > 0 ? (
                    <div className="mb-3 bg-[#F7F8FA] rounded-xl px-3 py-2.5 flex flex-col gap-1">
                      {alert.dishes.map((d, i) => (
                        <p key={i} className="text-xs text-[#111828] font-medium">{d}</p>
                      ))}
                    </div>
                  ) : null}

                  {/* Bouton action ou Undo (sauf alertes cash, qui sont read-only) */}
                  {cfg.readOnly ? (
                    <div className="mt-1 bg-white/60 rounded-xl px-4 py-3 flex items-center gap-3 border border-[#C84B31]/15">
                      <div className="w-8 h-8 rounded-full bg-[#C84B31]/10 flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#111828]">
                          Le manager encaisse le cash
                        </p>
                        <p className="text-xs text-[#99A1AF] mt-0.5 leading-snug">
                          Apportez l&apos;addition au client et prévenez le manager.
                          L&apos;alerte disparaîtra dès confirmation.
                        </p>
                      </div>
                    </div>
                  ) : isTaken ? (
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
