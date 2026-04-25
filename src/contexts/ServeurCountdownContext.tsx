'use client'
/**
 * Contexte partagé pour le countdown serveur.
 * Placé au niveau du layout dashboard → survit à la navigation entre pages.
 * Le timer continue de tourner même si la page Serveur est démontée.
 */
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import {
  updateOrderStatusAction,
  updateOrderItemStatusAction,
} from '@/app/(dashboard)/order-actions'
import { markServerCallHandledAction } from '@/app/(dashboard)/serveur/actions'

export type AlertType = 'call' | 'ready' | 'cash'

export type ServerAlert = {
  key:          string
  type:         AlertType
  table:        string
  orderId:      string
  serverCallId?: string
  /**
   * Depuis migration 010 : les alertes 'ready' portent la liste des plats
   * effectivement prêts (order_items.status='ready'). Quand le serveur valide
   * "Marquer comme servi", on fait avancer CHACUN de ces items en 'delivered'
   * au lieu de basculer toute la commande d'un coup. Si la cuisine a d'autres
   * plats en prépa, ils restent en cuisine — le client est servi au fur
   * et à mesure.
   */
  itemIds?:     string[]
  message:      string
  createdAt:    string
  /**
   * Legacy : liste texte "×2 Tajine" pour compat. Toujours renseigné.
   */
  dishes?:      string[]
  /**
   * Migration 011 — format riche : nom du plat + lignes de modifiers.
   * Si présent, la Vue Serveur affiche ces lignes structurées pour voir
   * exactement ce que le client a choisi (ex. cuisson, accompagnement,
   * extras) sans avoir à rouvrir la commande.
   */
  dishLines?:   Array<{ label: string; modifiers: string[] }>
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
  // Après 3s → exécute l'action serveur et marque comme traité.
  // (réduit de 8s à 3s en avril 2026 — feedback Yassir : trop long, donne
  // l'impression que le bouton bug)
  //
  // Depuis avril 2026 (règles A + C) :
  //   - 'cash'  : read-only (c'est le manager qui encaisse) → aucune action
  //   - 'call'  : juste marquer server_calls.handled
  //   - 'ready' : si itemIds présent (migration 010), on delivre PAR PLAT
  //               (le chef a coché certains plats comme 'ready', le serveur
  //               les apporte, les autres restent en cuisine) ;
  //               sinon, fallback legacy : on bascule toute la commande
  //               en 'delivered' (updateOrderStatusAction).
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now()
      setPending((prev) => {
        let changed = false
        const next = new Map(prev)
        for (const [key, { alert, takenAt }] of next) {
          if (now - takenAt > 3000) {
            if (alert.serverCallId) {
              markServerCallHandledAction(alert.serverCallId).catch(console.error)
            }
            if (alert.type === 'ready') {
              if (alert.itemIds && alert.itemIds.length > 0) {
                // Nouveau (migration 010) : livraison par plat
                for (const itemId of alert.itemIds) {
                  updateOrderItemStatusAction(itemId, 'delivered').catch(console.error)
                }
              } else if (alert.orderId) {
                // Fallback legacy : commande entière (utile si appelé d'ailleurs)
                updateOrderStatusAction(alert.orderId, 'delivered').catch(console.error)
              }
            }
            // alert.type === 'cash' : aucune action — c'est le manager qui confirme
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
