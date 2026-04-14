'use client'
/**
 * Contexte partagé pour le countdown serveur.
 * Placé au niveau du layout dashboard → survit à la navigation entre pages.
 * Le timer continue de tourner même si la page Serveur est démontée.
 */
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { updateOrderStatusAction, confirmCashPaymentAction } from '@/app/(dashboard)/order-actions'
import { markServerCallHandledAction } from '@/app/(dashboard)/serveur/actions'

export type AlertType = 'call' | 'ready' | 'cash'

export type ServerAlert = {
  key:          string
  type:         AlertType
  table:        string
  orderId:      string
  serverCallId?: string
  message:      string
  createdAt:    string
  dishes?:      string[]
}

type PendingEntry = { alert: ServerAlert; takenAt: number }

type ServeurCountdownCtx = {
  pending:      Map<string, PendingEntry>
  dismissed:    Set<string>
  handleAction: (alert: ServerAlert) => void
  handleUndo:   (key: string) => void
}

const Ctx = createContext<ServeurCountdownCtx | null>(null)

export function ServeurCountdownProvider({ children }: { children: ReactNode }) {
  const [pending,   setPending]   = useState<Map<string, PendingEntry>>(new Map())
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())

  // Countdown : tourne en permanence, même hors page Serveur.
  // Après 8s → exécute l'action serveur et marque comme traité.
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now()
      setPending((prev) => {
        let changed = false
        const next = new Map(prev)
        for (const [key, { alert, takenAt }] of next) {
          if (now - takenAt > 8000) {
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
    }, 500)
    return () => clearInterval(interval)
  }, [])

  const handleAction = useCallback((alert: ServerAlert) => {
    setPending((prev) => new Map(prev).set(alert.key, { alert, takenAt: Date.now() }))
  }, [])

  const handleUndo = useCallback((key: string) => {
    setPending((prev) => { const n = new Map(prev); n.delete(key); return n })
  }, [])

  return (
    <Ctx.Provider value={{ pending, dismissed, handleAction, handleUndo }}>
      {children}
    </Ctx.Provider>
  )
}

export function useServeurCountdown() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useServeurCountdown must be used within ServeurCountdownProvider')
  return ctx
}
