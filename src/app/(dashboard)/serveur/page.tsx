'use client'
import { useState } from 'react'
import { cn, formatTimeAgo } from '@/lib/utils'

type AlertType = 'call' | 'cash' | 'ready'

type Alert = {
  id: string
  type: AlertType
  table: string
  message: string
  createdAt: Date
  done: boolean
}

const TYPE_CONFIG: Record<AlertType, { emoji: string; label: string; bg: string; btn: string; btnLabel: string }> = {
  ready: {
    emoji: '🍽️',
    label: 'Commande prête',
    bg: 'bg-green-500/10 border-green-400/20',
    btn: 'bg-green-500 text-white hover:bg-green-600',
    btnLabel: 'Marquer comme servie',
  },
  call: {
    emoji: '🔔',
    label: 'Appel serveur',
    bg: 'bg-blue-400/10 border-blue-400/20',
    btn: 'bg-[#111828] text-white hover:bg-[#111828]/80',
    btnLabel: 'Pris en compte',
  },
  cash: {
    emoji: '💵',
    label: 'Cash à encaisser',
    bg: 'bg-[#C84B31]/10 border-[#C84B31]/30',
    btn: 'bg-[#C84B31] text-white hover:bg-[#C84B31]/90',
    btnLabel: '✓ Cash encaissé',
  },
}

const INITIAL_ALERTS: Alert[] = [
  { id: 'a1', type: 'ready', table: 'T3', message: 'Couscous royal × 3, Harira × 3', createdAt: new Date(Date.now() - 1 * 60000), done: false },
  { id: 'a2', type: 'cash', table: 'T4', message: 'Addition : 195 MAD', createdAt: new Date(Date.now() - 5 * 60000), done: false },
  { id: 'a3', type: 'call', table: 'T7', message: 'Le client demande de l\'aide', createdAt: new Date(Date.now() - 8 * 60000), done: false },
  { id: 'a4', type: 'ready', table: 'T10', message: 'Couscous × 4, Chorba × 4', createdAt: new Date(Date.now() - 12 * 60000), done: false },
]

export default function ServeurPage() {
  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS)

  const handle = (id: string) => {
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, done: true } : a))
  }

  const active = alerts.filter((a) => !a.done)
  const done = alerts.filter((a) => a.done)

  return (
    <div className="flex flex-col min-h-full bg-[#F7F8FA]">

      {/* Header mobile */}
      <div className="bg-white border-b border-[#F7F8FA] px-6 py-5 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-[#111828] text-lg font-bold">Vue Serveur</h1>
          <p className="text-[#99A1AF] text-sm">{active.length} alerte{active.length > 1 ? 's' : ''} en attente</p>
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
                return (
                  <div
                    key={alert.id}
                    className={cn(
                      'bg-white rounded-2xl border-2 p-5 transition-all duration-200',
                      cfg.bg
                    )}
                  >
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
                    <button
                      onClick={() => handle(alert.id)}
                      className={cn(
                        'w-full py-3 rounded-xl text-sm font-semibold transition-all duration-150',
                        cfg.btn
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
        {active.length === 0 && (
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

        {/* Historique */}
        {done.length > 0 && (
          <div>
            <p className="text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-3">Traité</p>
            <div className="flex flex-col gap-2">
              {done.map((alert) => (
                <div key={alert.id} className="bg-white/60 rounded-xl border border-[#F7F8FA] px-4 py-3 flex items-center gap-3 opacity-50">
                  <span className="text-lg">{TYPE_CONFIG[alert.type].emoji}</span>
                  <div>
                    <p className="text-sm text-[#99A1AF] line-through">{alert.table} — {TYPE_CONFIG[alert.type].label}</p>
                  </div>
                  <svg className="w-4 h-4 text-green-400 ml-auto flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
