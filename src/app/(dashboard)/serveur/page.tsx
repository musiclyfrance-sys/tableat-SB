'use client'
import { useState, useEffect, useRef } from 'react'
import { cn, formatTimeAgo } from '@/lib/utils'
import { addNote } from '@/lib/serverNotesStore'

type AlertType = 'call' | 'cash' | 'ready'

type Alert = {
  id: string
  orderId: string
  type: AlertType
  table: string
  message: string
  createdAt: Date
  done: boolean
  doneAt?: Date          // moment où ça a été validé
  undoDeadline?: number  // timestamp jusqu'auquel "Annuler" est visible
}

const UNDO_DELAY = 6000  // 6 secondes pour annuler

const TYPE_CONFIG: Record<AlertType, {
  emoji: string; label: string
  bg: string; btn: string; btnLabel: string
}> = {
  ready: {
    emoji: '🍽️', label: 'Commande prête',
    bg: 'bg-green-500/10 border-green-400/20',
    btn: 'bg-green-500 text-white hover:bg-green-600',
    btnLabel: 'Marquer comme servie',
  },
  call: {
    emoji: '🔔', label: 'Appel serveur',
    bg: 'bg-blue-400/10 border-blue-400/20',
    btn: 'bg-[#111828] text-white hover:bg-[#111828]/80',
    btnLabel: 'Pris en compte',
  },
  cash: {
    emoji: '💵', label: 'Cash à encaisser',
    bg: 'bg-[#C84B31]/10 border-[#C84B31]/30',
    btn: 'bg-[#C84B31] text-white hover:bg-[#C84B31]/90',
    btnLabel: '✓ Cash encaissé',
  },
}

const INITIAL_ALERTS: Alert[] = [
  { id: 'a1', orderId: 'o2', type: 'ready', table: 'T3', message: 'Couscous royal × 3, Harira × 3', createdAt: new Date(Date.now() - 1 * 60000), done: false },
  { id: 'a2', orderId: 'o3', type: 'cash', table: 'T4', message: 'Addition : 195 MAD', createdAt: new Date(Date.now() - 5 * 60000), done: false },
  { id: 'a3', orderId: 'o4', type: 'call', table: 'T7', message: 'Le client demande de l\'aide', createdAt: new Date(Date.now() - 8 * 60000), done: false },
  { id: 'a4', orderId: 'o7', type: 'ready', table: 'T10', message: 'Couscous × 4, Chorba × 4', createdAt: new Date(Date.now() - 12 * 60000), done: false },
]

export default function ServeurPage() {
  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS)
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({})
  const [noteOpen, setNoteOpen] = useState<string | null>(null)
  const [savedNotes, setSavedNotes] = useState<Record<string, string>>({})
  const [now, setNow] = useState(Date.now())
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Tick chaque seconde pour la barre de progression "Annuler"
  useEffect(() => {
    timerRef.current = setInterval(() => setNow(Date.now()), 500)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  // Valider une alerte : elle passe en "done" avec un délai d'annulation
  const handle = (alertId: string) => {
    const deadline = Date.now() + UNDO_DELAY
    setAlerts((prev) => prev.map((a) =>
      a.id === alertId ? { ...a, done: true, doneAt: new Date(), undoDeadline: deadline } : a
    ))
  }

  // Annuler : remettre l'alerte en active
  const undo = (alertId: string) => {
    setAlerts((prev) => prev.map((a) =>
      a.id === alertId ? { ...a, done: false, doneAt: undefined, undoDeadline: undefined } : a
    ))
  }

  const saveNote = (alert: Alert) => {
    const text = (noteInputs[alert.id] ?? '').trim()
    if (!text) return
    addNote({ orderId: alert.orderId, tableLabel: alert.table, text, author: 'Serveur', timestamp: new Date() })
    setSavedNotes((prev) => ({ ...prev, [alert.id]: text }))
    setNoteInputs((prev) => ({ ...prev, [alert.id]: '' }))
    setNoteOpen(null)
  }

  const active = alerts.filter((a) => !a.done)
  const done = alerts.filter((a) => a.done)

  return (
    <div className="flex flex-col min-h-full bg-[#F7F8FA]">

      {/* Header */}
      <div className="bg-white border-b border-[#F7F8FA] px-6 py-5 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-[#111828] text-lg font-bold">Vue Serveur</h1>
          <p className="text-[#99A1AF] text-sm">{active.length} alerte{active.length !== 1 ? 's' : ''} en attente</p>
        </div>
        {active.length > 0 && (
          <div className="w-8 h-8 bg-[#C84B31] rounded-full flex items-center justify-center animate-pulse">
            <span className="text-white text-sm font-bold">{active.length}</span>
          </div>
        )}
      </div>

      <div className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">

        {/* Alertes actives */}
        {active.length > 0 && (
          <div className="mb-8">
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3">À traiter</p>
            <div className="flex flex-col gap-3">
              {active.map((alert) => {
                const cfg = TYPE_CONFIG[alert.type]
                const hasSavedNote = !!savedNotes[alert.id]
                const isNoteOpen = noteOpen === alert.id

                return (
                  <div key={alert.id} className={cn('bg-white rounded-2xl border-2 p-5 transition-all duration-200', cfg.bg)}>

                    <div className="flex items-start gap-3 mb-4">
                      <span className="text-2xl">{cfg.emoji}</span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-[#111828] font-bold text-base">{alert.table}</p>
                          <span className="text-xs text-[#99A1AF]">{formatTimeAgo(alert.createdAt.toISOString())}</span>
                        </div>
                        <p className="text-xs font-semibold text-[#C84B31] uppercase tracking-wide mt-0.5">{cfg.label}</p>
                        <p className="text-sm text-[#99A1AF] mt-1">{alert.message}</p>
                      </div>
                    </div>

                    {/* Note sauvegardée */}
                    {hasSavedNote && (
                      <div className="mb-3 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 flex items-start gap-2">
                        <span className="text-sm flex-shrink-0">📝</span>
                        <div>
                          <p className="text-xs font-semibold text-amber-700">Note envoyée au manager</p>
                          <p className="text-xs text-amber-600 mt-0.5 italic">"{savedNotes[alert.id]}"</p>
                        </div>
                      </div>
                    )}

                    {/* Zone note */}
                    {isNoteOpen && (
                      <div className="mb-3">
                        <textarea
                          autoFocus
                          value={noteInputs[alert.id] ?? ''}
                          onChange={(e) => setNoteInputs((prev) => ({ ...prev, [alert.id]: e.target.value }))}
                          placeholder="Ex : client allergique aux noix, a demandé sans sel…"
                          rows={2}
                          className="w-full px-3 py-2.5 text-sm text-[#111828] placeholder-[#99A1AF] border border-[#99A1AF]/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 resize-none"
                        />
                        <div className="flex gap-2 mt-2">
                          <button onClick={() => setNoteOpen(null)}
                            className="flex-1 py-2 rounded-lg text-xs font-semibold text-[#99A1AF] bg-[#F7F8FA] hover:bg-[#99A1AF]/10 transition-colors">
                            Annuler
                          </button>
                          <button onClick={() => saveNote(alert)}
                            disabled={!(noteInputs[alert.id] ?? '').trim()}
                            className="flex-1 py-2 rounded-lg text-xs font-semibold text-white bg-[#111828] hover:bg-[#111828]/80 transition-colors disabled:opacity-40">
                            Envoyer au manager
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2">
                      {!isNoteOpen && (
                        <button onClick={() => setNoteOpen(alert.id)}
                          className="flex items-center gap-1.5 px-3 py-3 rounded-xl text-xs font-semibold text-[#99A1AF] bg-[#F7F8FA] hover:bg-[#99A1AF]/10 transition-colors flex-shrink-0">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Note
                        </button>
                      )}
                      <button onClick={() => handle(alert.id)}
                        className={cn('flex-1 py-3 rounded-xl text-sm font-semibold transition-all duration-150', cfg.btn)}>
                        {cfg.btnLabel}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* État vide */}
        {active.length === 0 && done.length === 0 && (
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

        {/* Historique — avec undo */}
        {done.length > 0 && (
          <div>
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3">Traité</p>
            <div className="flex flex-col gap-2">
              {done.map((alert) => {
                const cfg = TYPE_CONFIG[alert.type]
                const canUndo = alert.undoDeadline && now < alert.undoDeadline
                const undoPct = canUndo
                  ? Math.max(0, ((alert.undoDeadline! - now) / UNDO_DELAY) * 100)
                  : 0

                return (
                  <div key={alert.id} className={cn(
                    'bg-white rounded-2xl border overflow-hidden transition-all duration-300',
                    canUndo ? 'border-[#C84B31]/20 shadow-sm' : 'border-[#F7F8FA] opacity-55'
                  )}>
                    <div className="px-4 py-3.5 flex items-center gap-3">
                      <span className={cn('text-lg', !canUndo && 'grayscale')}>{cfg.emoji}</span>

                      <div className="flex-1 min-w-0">
                        <p className={cn('text-sm font-semibold', canUndo ? 'text-[#111828]' : 'text-[#99A1AF] line-through')}>
                          {alert.table} — {cfg.label}
                        </p>
                        {savedNotes[alert.id] && (
                          <p className="text-[10px] text-amber-500 mt-0.5">📝 {savedNotes[alert.id]}</p>
                        )}
                      </div>

                      {/* Bouton annuler (pendant le délai) */}
                      {canUndo ? (
                        <button
                          onClick={() => undo(alert.id)}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C84B31]/10 text-[#C84B31] text-xs font-bold hover:bg-[#C84B31]/20 transition-colors flex-shrink-0"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                          </svg>
                          Annuler
                        </button>
                      ) : (
                        /* Bouton remettre en actif (après le délai, toujours possible) */
                        <button
                          onClick={() => undo(alert.id)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F7F8FA] text-[#99A1AF] text-[10px] font-semibold hover:bg-[#99A1AF]/10 hover:text-[#111828] transition-colors flex-shrink-0"
                          title="Remettre en attente"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                          </svg>
                          Remettre
                        </button>
                      )}

                      {!canUndo && (
                        <svg className="w-4 h-4 text-green-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>

                    {/* Barre de progression du délai d'annulation */}
                    {canUndo && (
                      <div className="h-0.5 bg-[#F7F8FA]">
                        <div
                          className="h-full bg-[#C84B31] transition-all duration-500"
                          style={{ width: `${undoPct}%` }}
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
