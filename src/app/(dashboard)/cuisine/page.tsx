'use client'
import { useState } from 'react'
import { cn, formatTimeAgo } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'

type TicketStatus = 'pending' | 'preparing' | 'ready'

type Ticket = {
  id: string
  table: string
  items: { name: string; qty: number; note: string | null }[]
  status: TicketStatus
  createdAt: Date
}

const INITIAL_TICKETS: Ticket[] = [
  {
    id: 'tk1', table: 'T5', status: 'pending',
    createdAt: new Date(Date.now() - 2 * 60000),
    items: [
      { name: 'Brochettes de kefta', qty: 2, note: null },
      { name: 'Coca-Cola', qty: 2, note: null },
    ],
  },
  {
    id: 'tk2', table: 'T1', status: 'preparing',
    createdAt: new Date(Date.now() - 12 * 60000),
    items: [
      { name: 'Tajine agneau pruneaux', qty: 2, note: 'Sans coriandre' },
      { name: 'Salade marocaine', qty: 1, note: null },
    ],
  },
  {
    id: 'tk3', table: 'T8', status: 'preparing',
    createdAt: new Date(Date.now() - 8 * 60000),
    items: [
      { name: 'Mechoui d\'agneau', qty: 2, note: 'Cuisson bien cuite' },
      { name: 'Bastilla sucrée', qty: 2, note: null },
    ],
  },
  {
    id: 'tk4', table: 'T12', status: 'preparing',
    createdAt: new Date(Date.now() - 15 * 60000),
    items: [
      { name: 'Tajine de légumes', qty: 1, note: 'Végétarien' },
      { name: 'Soupe de lentilles', qty: 2, note: null },
      { name: 'Pain marocain', qty: 3, note: null },
    ],
  },
  {
    id: 'tk5', table: 'T3', status: 'ready',
    createdAt: new Date(Date.now() - 38 * 60000),
    items: [
      { name: 'Couscous royal', qty: 3, note: null },
      { name: 'Harira', qty: 3, note: 'Bien chaude' },
    ],
  },
  {
    id: 'tk6', table: 'T10', status: 'ready',
    createdAt: new Date(Date.now() - 45 * 60000),
    items: [
      { name: 'Couscous aux 7 légumes', qty: 4, note: null },
      { name: 'Chorba', qty: 4, note: null },
    ],
  },
]

const STATUS_CONFIG = {
  pending: {
    label: 'Nouvelle',
    bg: 'bg-blue-500/10 border-blue-400/30',
    badge: 'bg-blue-400/20 text-blue-400',
    btn: 'bg-[#111828] text-white hover:bg-[#111828]/80',
    btnLabel: 'Démarrer la préparation',
    nextStatus: 'preparing' as TicketStatus,
  },
  preparing: {
    label: 'En préparation',
    bg: 'bg-orange-400/10 border-orange-400/30',
    badge: 'bg-orange-400/20 text-orange-400',
    btn: 'bg-green-500 text-white hover:bg-green-600',
    btnLabel: '✓ Marquer comme prête',
    nextStatus: 'ready' as TicketStatus,
  },
  ready: {
    label: 'Prête à servir ✓',
    bg: 'bg-green-500/10 border-green-400/30',
    badge: 'bg-green-400/20 text-green-400',
    btn: 'bg-[#99A1AF]/20 text-[#99A1AF] cursor-default',
    btnLabel: 'En attente du serveur',
    nextStatus: 'ready' as TicketStatus,
  },
}

export default function CuisinePage() {
  const [tickets, setTickets] = useState<Ticket[]>(INITIAL_TICKETS)

  const advance = (id: string) => {
    setTickets((prev) => prev.map((t) => {
      if (t.id !== id) return t
      const next = STATUS_CONFIG[t.status].nextStatus
      return { ...t, status: next }
    }))
  }

  // Tri : plus ancien en premier dans chaque colonne
  const byStatus = (s: TicketStatus) =>
    tickets.filter((t) => t.status === s).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  return (
    <div className="flex flex-col min-h-full bg-[#0F1520]">
      <div className="px-8 py-5 border-b border-white/8 flex items-center justify-between">
        <div>
          <h1 className="text-white text-lg font-bold">Vue Cuisine</h1>
          <p className="text-[#99A1AF] text-sm mt-0.5">{tickets.filter(t => t.status !== 'ready').length} commandes à préparer</p>
        </div>
        <div className="flex items-center gap-3">
          {(['pending', 'preparing', 'ready'] as const).map((s) => (
            <div key={s} className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold',
              STATUS_CONFIG[s].badge
            )}>
              <span>{byStatus(s).length}</span>
              <span>{STATUS_CONFIG[s].label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 p-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        {(['pending', 'preparing', 'ready'] as const).map((col) => (
          <div key={col}>
            <p className={cn(
              'text-xs font-bold uppercase tracking-widest mb-3 px-1',
              col === 'pending' ? 'text-blue-400' : col === 'preparing' ? 'text-orange-400' : 'text-green-400'
            )}>
              {STATUS_CONFIG[col].label} ({byStatus(col).length})
            </p>
            <div className="flex flex-col gap-3">
              {byStatus(col).map((ticket, rankIdx) => {
                const ageMin = Math.floor((Date.now() - ticket.createdAt.getTime()) / 60000)
                const isUrgent = ticket.status === 'preparing' && ageMin >= 20
                const isFirst = rankIdx === 0 && ticket.status !== 'ready'
                return (
                <div
                  key={ticket.id}
                  className={cn(
                    'rounded-2xl border p-4 transition-all duration-300',
                    STATUS_CONFIG[ticket.status].bg,
                    isUrgent && 'ring-2 ring-red-500/50'
                  )}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-white text-xl font-black">{ticket.table}</span>
                      {isFirst && (
                        <span className="text-[9px] font-bold bg-white/10 text-white px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                          Priorité
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        'text-[10px] font-bold px-2 py-0.5 rounded-full',
                        STATUS_CONFIG[ticket.status].badge
                      )}>
                        {STATUS_CONFIG[ticket.status].label}
                      </span>
                      <span className={cn(
                        'text-xs font-medium',
                        isUrgent ? 'text-red-400 animate-pulse' : 'text-[#99A1AF]'
                      )}>
                        {isUrgent && '⚠️ '}{formatTimeAgo(ticket.createdAt.toISOString())}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 mb-4">
                    {ticket.items.map((item, i) => (
                      <div key={i} className="bg-white/5 rounded-lg px-3 py-2">
                        <p className="text-white text-sm font-semibold">
                          <span className="text-[#C84B31]">×{item.qty}</span> {item.name}
                        </p>
                        {item.note && (
                          <p className="text-[#99A1AF] text-xs italic mt-0.5">📝 {item.note}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {ticket.status !== 'ready' && (
                    <button
                      onClick={() => advance(ticket.id)}
                      className={cn(
                        'w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-150',
                        STATUS_CONFIG[ticket.status].btn
                      )}
                    >
                      {STATUS_CONFIG[ticket.status].btnLabel}
                    </button>
                  )}

                  {ticket.status === 'ready' && (
                    <div className="flex items-center justify-center gap-2 py-2.5 text-green-400 text-sm font-semibold">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      Serveur alerté
                    </div>
                  )}
                </div>
                )
              })}
              {byStatus(col).length === 0 && (
                <div className="rounded-2xl border border-white/5 border-dashed p-6 text-center">
                  <p className="text-[#99A1AF]/40 text-sm">Aucune commande</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
