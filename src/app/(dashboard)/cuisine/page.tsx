'use client'
import { useState } from 'react'
import { cn, formatTimeAgo } from '@/lib/utils'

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
    label: 'Nouvelles',
    labelShort: 'Nouvelle',
    bg: 'bg-blue-500/10 border-blue-400/30',
    badge: 'bg-blue-400/20 text-blue-400',
    sectionColor: 'text-blue-400',
    btn: 'bg-[#111828] text-white hover:bg-[#111828]/80',
    btnLabel: 'Démarrer la préparation',
    nextStatus: 'preparing' as TicketStatus,
    anchorId: 'section-pending',
  },
  preparing: {
    label: 'En préparation',
    labelShort: 'En préparation',
    bg: 'bg-orange-400/10 border-orange-400/30',
    badge: 'bg-orange-400/20 text-orange-400',
    sectionColor: 'text-orange-400',
    btn: 'bg-green-500 text-white hover:bg-green-600',
    btnLabel: '✓ Marquer comme prête',
    nextStatus: 'ready' as TicketStatus,
    anchorId: 'section-preparing',
  },
  ready: {
    label: 'Prêtes à servir',
    labelShort: 'Prête',
    bg: 'bg-green-500/10 border-green-400/30',
    badge: 'bg-green-400/20 text-green-400',
    sectionColor: 'text-green-400',
    btn: '',
    btnLabel: '',
    nextStatus: 'ready' as TicketStatus,
    anchorId: 'section-ready',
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

  // Marquer comme servie = retirer du tableau
  const markServed = (id: string) => {
    setTickets((prev) => prev.filter((t) => t.id !== id))
  }

  const byStatus = (s: TicketStatus) =>
    tickets.filter((t) => t.status === s).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  const statuses: TicketStatus[] = ['pending', 'preparing', 'ready']

  return (
    <div className="flex flex-col min-h-full bg-[#0F1520]">

      {/* Header */}
      <div className="px-4 md:px-8 py-4 md:py-5 border-b border-white/8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-white text-lg font-bold">Vue Cuisine</h1>
            <p className="text-[#99A1AF] text-sm mt-0.5">{tickets.filter(t => t.status !== 'ready').length} commandes à préparer</p>
          </div>

          {/* Badges cliquables — ancres vers chaque section */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {statuses.map((s) => (
              <a
                key={s}
                href={`#${STATUS_CONFIG[s].anchorId}`}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-80',
                  STATUS_CONFIG[s].badge
                )}
              >
                <span className="font-black">{byStatus(s).length}</span>
                <span>{STATUS_CONFIG[s].labelShort}</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Colonnes — 1 col sur mobile (avec sections en anchor), 3 cols sur desktop */}
      <div className="flex-1 p-4 md:p-6 flex flex-col md:grid md:grid-cols-3 gap-6 md:gap-4 items-start overflow-y-auto">
        {statuses.map((col) => (
          <div key={col} id={STATUS_CONFIG[col].anchorId} className="scroll-mt-4 w-full">
            {/* Titre de section */}
            <div className="flex items-center justify-between mb-3 px-1">
              <p className={cn('text-xs font-bold uppercase tracking-widest', STATUS_CONFIG[col].sectionColor)}>
                {STATUS_CONFIG[col].label}
              </p>
              <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full', STATUS_CONFIG[col].badge)}>
                {byStatus(col).length}
              </span>
            </div>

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
                    {/* Entête ticket */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-white text-xl font-black">{ticket.table}</span>
                        {isFirst && (
                          <span className="text-[9px] font-bold bg-white/10 text-white px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                            Priorité
                          </span>
                        )}
                      </div>
                      <span className={cn('text-xs font-medium', isUrgent ? 'text-red-400 animate-pulse' : 'text-[#99A1AF]')}>
                        {isUrgent && '⚠️ '}{formatTimeAgo(ticket.createdAt.toISOString())}
                      </span>
                    </div>

                    {/* Plats */}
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

                    {/* Bouton d'action */}
                    {ticket.status === 'pending' && (
                      <button
                        onClick={() => advance(ticket.id)}
                        className={cn('w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-150', STATUS_CONFIG.pending.btn)}
                      >
                        {STATUS_CONFIG.pending.btnLabel}
                      </button>
                    )}

                    {ticket.status === 'preparing' && (
                      <button
                        onClick={() => advance(ticket.id)}
                        className={cn('w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-150', STATUS_CONFIG.preparing.btn)}
                      >
                        {STATUS_CONFIG.preparing.btnLabel}
                      </button>
                    )}

                    {ticket.status === 'ready' && (
                      <button
                        onClick={() => markServed(ticket.id)}
                        className="w-full py-2.5 rounded-xl bg-green-500/20 border border-green-400/30 text-green-400 text-sm font-semibold hover:bg-green-500/30 transition-all duration-150 flex items-center justify-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                        Marquer comme servie
                      </button>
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
