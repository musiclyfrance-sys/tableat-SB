'use client'
import { cn, formatTimeAgo } from '@/lib/utils'
import type { Table } from '@/hooks/useRealtimeTables'
import type { Order } from '@/hooks/useRealtimeOrders'

type Props = {
  table: Table
  orders: Order[]
  onClick: () => void
  isSelected: boolean
}

// Dérive le statut affiché à partir des commandes actives
// Priorité : cash > ready > preparing > pending > libre
function deriveCardStatus(table: Table, tableOrders: Order[]): {
  label: string
  color: string
  dot: string
  border: string
  pulsing: boolean
} {
  if (table.status === 'libre' || tableOrders.length === 0) {
    return { label: 'Libre', color: 'bg-white/10 text-[#99A1AF]', dot: 'bg-[#99A1AF]/40', border: 'border-[#F7F8FA]', pulsing: false }
  }

  // Priorité 1 : cash à encaisser
  if (table.status === 'cash_a_encaisser' || tableOrders.some(o => o.payment_method === 'cash' && o.status === 'delivered')) {
    return { label: 'Cash', color: 'bg-[#C84B31]/20 text-[#C84B31]', dot: 'bg-[#C84B31]', border: 'border-[#C84B31]/30', pulsing: true }
  }

  // Priorité 2 : une commande est prête (à servir) — seulement si status='ready', pas 'delivered'
  if (tableOrders.some(o => o.status === 'ready')) {
    return { label: 'À servir', color: 'bg-orange-400/20 text-orange-500', dot: 'bg-orange-400', border: 'border-orange-400/30', pulsing: true }
  }

  // Priorité 3 : en préparation
  if (tableOrders.some(o => o.status === 'preparing')) {
    return { label: 'Prépa.', color: 'bg-amber-400/20 text-amber-600', dot: 'bg-amber-400', border: 'border-amber-400/30', pulsing: false }
  }

  // Priorité 4 : nouvelle commande en attente
  if (tableOrders.some(o => o.status === 'pending')) {
    return { label: 'Nouvelle', color: 'bg-blue-400/20 text-blue-500', dot: 'bg-blue-400', border: 'border-blue-400/30', pulsing: true }
  }

  // Fallback : en cours générique
  return { label: 'En cours', color: 'bg-green-500/20 text-green-500', dot: 'bg-green-400', border: 'border-green-500/30', pulsing: false }
}

export default function TableCard({ table, orders, onClick, isSelected }: Props) {
  const tableOrders = orders.filter((o) => o.table_id === table.id)
  const mostRecentOrder = tableOrders[tableOrders.length - 1] ?? null
  const s = deriveCardStatus(table, tableOrders)
  const totalAmount = tableOrders.reduce((sum, o) => sum + o.total_amount, 0)
  const totalItems  = tableOrders.reduce((sum, o) => sum + o.items.length, 0)

  return (
    <button
      onClick={onClick}
      className={cn(
        'relative flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all duration-200 cursor-pointer group aspect-square',
        isSelected
          ? 'ring-2 ring-[#C84B31] ring-offset-2 scale-105 shadow-xl'
          : 'hover:scale-105 hover:shadow-lg',
        table.status === 'libre'
          ? 'bg-white border-[#F7F8FA] hover:border-[#99A1AF]/30'
          : `bg-white ${s.border} shadow-sm`,
      )}
    >
      {/* Dot statut */}
      <div className="absolute top-2.5 right-2.5">
        <span className={cn('block w-2 h-2 rounded-full', s.dot, s.pulsing && 'animate-pulse')} />
      </div>

      {/* Nom de la table */}
      <span className={cn(
        'text-xl font-black mb-1 transition-colors leading-none',
        table.status === 'libre' ? 'text-[#99A1AF]' : 'text-[#111828]'
      )}>
        {table.name}
      </span>

      {/* Statut dérivé des commandes */}
      <span className={cn(
        'text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full text-center leading-tight',
        s.color
      )}>
        {s.label}
      </span>

      {/* Montant si occupée */}
      {tableOrders.length > 0 && totalAmount > 0 && (
        <span className="text-[9px] text-[#99A1AF] mt-1 font-semibold">
          {totalAmount.toLocaleString('fr-FR')} MAD
        </span>
      )}

      {/* Heure si commande active */}
      {mostRecentOrder && (
        <span className="text-[8px] text-[#99A1AF]/60 mt-0.5">
          {formatTimeAgo(mostRecentOrder.created_at)}
        </span>
      )}
    </button>
  )
}
