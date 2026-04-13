'use client'
import { cn, TABLE_STATUS, formatTimeAgo } from '@/lib/utils'
import type { Table } from '@/hooks/useRealtimeTables'
import type { Order } from '@/hooks/useRealtimeOrders'

type Props = {
  table: Table
  orders: Order[]
  onClick: () => void
  isSelected: boolean
}

export default function TableCard({ table, orders, onClick, isSelected }: Props) {
  const activeOrder = orders.find((o) => o.table_id === table.id)
  const s = TABLE_STATUS[table.status] ?? TABLE_STATUS.libre
  const isPulsing = table.status === 'commande_en_cours' || table.status === 'cash_a_encaisser'

  return (
    <button
      onClick={onClick}
      className={cn(
        'relative flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer group aspect-square',
        isSelected
          ? 'ring-2 ring-[#C84B31] ring-offset-2 scale-105'
          : 'hover:scale-105 hover:shadow-lg',
        table.status === 'libre'
          ? 'bg-white border-[#F7F8FA] hover:border-[#99A1AF]/30'
          : `bg-white ${s.border} border-2 shadow-sm`,
      )}
    >
      {/* Dot statut */}
      <div className="absolute top-3 right-3 flex items-center gap-1">
        <span className={cn(
          'w-2 h-2 rounded-full',
          s.dot,
          isPulsing && 'animate-pulse'
        )} />
      </div>

      {/* Nom de la table */}
      <span className={cn(
        'text-2xl font-black mb-1 transition-colors',
        table.status === 'libre' ? 'text-[#99A1AF]' : 'text-[#111828]'
      )}>
        {table.name}
      </span>

      {/* Statut */}
      <span className={cn(
        'text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full',
        s.color
      )}>
        {s.label}
      </span>

      {/* Info commande */}
      {activeOrder && (
        <span className="text-[10px] text-[#99A1AF] mt-1.5">
          {formatTimeAgo(activeOrder.created_at)} · {activeOrder.items.length} plat{activeOrder.items.length > 1 ? 's' : ''}
        </span>
      )}

      {/* Capacité si libre */}
      {table.status === 'libre' && (
        <span className="text-[10px] text-[#99A1AF]/50 mt-1">{table.capacity} couverts</span>
      )}
    </button>
  )
}
