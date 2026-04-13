'use client'
import { useState } from 'react'
import { cn, formatPrice, formatTimeAgo, ORDER_STATUS } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'

type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'served'

type OrderRow = {
  id: string
  table: string
  customers: string[]
  items: { name: string; qty: number; customer: string }[]
  total: number
  status: OrderStatus
  paymentMethod: 'card' | 'cash' | null
  createdAt: Date
}

const ORDERS: OrderRow[] = [
  {
    id: 'o4', table: 'T5', status: 'pending', paymentMethod: null, total: 232,
    createdAt: new Date(Date.now() - 2 * 60000), customers: ['Hamid', 'Fatima'],
    items: [
      { name: 'Brochettes de kefta', qty: 1, customer: 'Hamid' },
      { name: 'Coca-Cola', qty: 1, customer: 'Hamid' },
      { name: 'Spaghetti bolognaise', qty: 1, customer: 'Fatima' },
      { name: 'Jus d\'orange frais', qty: 1, customer: 'Fatima' },
    ],
  },
  {
    id: 'o5', table: 'T8', status: 'confirmed', paymentMethod: null, total: 460,
    createdAt: new Date(Date.now() - 8 * 60000), customers: ['Rachid', 'Zineb'],
    items: [
      { name: 'Mechoui d\'agneau', qty: 1, customer: 'Rachid' },
      { name: 'Bastilla sucrée', qty: 1, customer: 'Rachid' },
      { name: 'Mechoui d\'agneau', qty: 1, customer: 'Zineb' },
      { name: 'Thé à la menthe', qty: 1, customer: 'Zineb' },
    ],
  },
  {
    id: 'o1', table: 'T1', status: 'preparing', paymentMethod: null, total: 321,
    createdAt: new Date(Date.now() - 12 * 60000), customers: ['Karim', 'Nadia'],
    items: [
      { name: 'Tajine agneau pruneaux', qty: 1, customer: 'Karim' },
      { name: 'Salade marocaine', qty: 1, customer: 'Karim' },
      { name: 'Couscous royal', qty: 1, customer: 'Nadia' },
      { name: 'Eau minérale 1L', qty: 1, customer: 'Nadia' },
    ],
  },
  {
    id: 'o6', table: 'T12', status: 'preparing', paymentMethod: null, total: 235,
    createdAt: new Date(Date.now() - 15 * 60000), customers: ['Leila', 'Amine'],
    items: [
      { name: 'Tajine de légumes', qty: 1, customer: 'Leila' },
      { name: 'Soupe de lentilles', qty: 1, customer: 'Leila' },
      { name: 'Soupe de lentilles', qty: 1, customer: 'Amine' },
      { name: 'Pain marocain', qty: 2, customer: 'Amine' },
    ],
  },
  {
    id: 'o2', table: 'T3', status: 'ready', paymentMethod: null, total: 540,
    createdAt: new Date(Date.now() - 38 * 60000), customers: ['Yassine', 'Salma', 'Omar'],
    items: [
      { name: 'Couscous royal', qty: 1, customer: 'Yassine' },
      { name: 'Harira', qty: 1, customer: 'Yassine' },
      { name: 'Pastilla au poulet', qty: 1, customer: 'Salma' },
      { name: 'Harira', qty: 1, customer: 'Salma' },
      { name: 'Tajine kefta', qty: 1, customer: 'Omar' },
      { name: 'Thé à la menthe', qty: 3, customer: 'Omar' },
    ],
  },
  {
    id: 'o7', table: 'T10', status: 'ready', paymentMethod: null, total: 650,
    createdAt: new Date(Date.now() - 45 * 60000), customers: ['Samir', 'Houda', 'Tariq', 'Rim'],
    items: [
      { name: 'Couscous aux 7 légumes', qty: 1, customer: 'Samir' },
      { name: 'Chorba', qty: 1, customer: 'Samir' },
      { name: 'Couscous aux 7 légumes', qty: 1, customer: 'Houda' },
      { name: 'Couscous royal', qty: 1, customer: 'Tariq' },
      { name: 'Tajine merguez', qty: 1, customer: 'Rim' },
    ],
  },
  {
    id: 'o3', table: 'T4', status: 'served', paymentMethod: 'cash', total: 195,
    createdAt: new Date(Date.now() - 55 * 60000), customers: ['Mehdi', 'Aicha'],
    items: [
      { name: 'Pastilla au poulet', qty: 1, customer: 'Mehdi' },
      { name: 'Jus d\'orange frais', qty: 1, customer: 'Mehdi' },
      { name: 'Harira', qty: 1, customer: 'Aicha' },
    ],
  },
]

const FILTER_OPTIONS: (OrderStatus | 'all')[] = ['all', 'pending', 'confirmed', 'preparing', 'ready', 'served']
const FILTER_LABELS: Record<string, string> = {
  all: 'Toutes', pending: 'Nouvelles', confirmed: 'Confirmées',
  preparing: 'En préparation', ready: 'Prêtes', served: 'Servies',
}

export default function CommandesPage() {
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
  const [expanded, setExpanded] = useState<string | null>(null)

  const filtered = filter === 'all' ? ORDERS : ORDERS.filter((o) => o.status === filter)

  return (
    <div className="flex flex-col min-h-full">
      <Header title="Commandes" subtitle={`${ORDERS.filter(o => o.status !== 'served').length} commandes en cours`} />

      <div className="p-6 md:p-8">

        {/* Filtres */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          {FILTER_OPTIONS.map((f) => {
            const count = f === 'all' ? ORDERS.length : ORDERS.filter((o) => o.status === f).length
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150',
                  filter === f
                    ? 'bg-[#111828] text-white'
                    : 'bg-white border border-[#F7F8FA] text-[#99A1AF] hover:text-[#111828] hover:border-[#99A1AF]/30'
                )}
              >
                {FILTER_LABELS[f]}
                <span className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-bold',
                  filter === f ? 'bg-white/20 text-white' : 'bg-[#F7F8FA] text-[#99A1AF]'
                )}>{count}</span>
              </button>
            )
          })}
        </div>

        {/* Liste des commandes */}
        <div className="flex flex-col gap-3">
          {filtered.map((order) => {
            const isExpanded = expanded === order.id
            const s = ORDER_STATUS[order.status]
            const isCash = order.paymentMethod === 'cash' && order.status === 'served'

            // Grouper par client
            const byCustomer = order.customers.map((name) => ({
              name,
              items: order.items.filter((i) => i.customer === name),
            }))

            return (
              <div key={order.id} className="bg-white rounded-2xl border border-[#F7F8FA] overflow-hidden">
                {/* Ligne principale */}
                <button
                  onClick={() => setExpanded(isExpanded ? null : order.id)}
                  className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#F7F8FA]/50 transition-colors text-left"
                >
                  {/* Table */}
                  <div className="w-10 h-10 bg-[#111828] rounded-xl flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-xs font-black">{order.table}</span>
                  </div>

                  {/* Clients */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm font-semibold text-[#111828]">
                        {order.customers.join(', ')}
                      </p>
                      {isCash && (
                        <span className="text-[10px] font-bold bg-[#C84B31]/10 text-[#C84B31] px-2 py-0.5 rounded-full">💵 Cash à encaisser</span>
                      )}
                    </div>
                    <p className="text-xs text-[#99A1AF]">
                      {order.items.length} plat{order.items.length > 1 ? 's' : ''} · {formatTimeAgo(order.createdAt.toISOString())}
                    </p>
                  </div>

                  {/* Statut */}
                  <span className={cn('text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0', s.bg, s.color)}>
                    {s.label}
                  </span>

                  {/* Total */}
                  <span className="text-sm font-black text-[#111828] flex-shrink-0">{formatPrice(order.total)}</span>

                  {/* Chevron */}
                  <svg className={cn('w-4 h-4 text-[#99A1AF] flex-shrink-0 transition-transform duration-200', isExpanded && 'rotate-180')}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Détail déplié — plats par client */}
                {isExpanded && (
                  <div className="border-t border-[#F7F8FA] px-6 py-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                      {byCustomer.map((group) => (
                        <div key={group.name} className="bg-[#F7F8FA] rounded-xl p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-5 h-5 bg-[#111828] rounded-full flex items-center justify-center">
                              <span className="text-white text-[9px] font-bold">{group.name[0]}</span>
                            </div>
                            <span className="text-xs font-bold text-[#111828]">{group.name}</span>
                          </div>
                          {group.items.map((item, i) => (
                            <p key={i} className="text-xs text-[#99A1AF]">
                              <span className="text-[#C84B31] font-bold">×{item.qty}</span> {item.name}
                            </p>
                          ))}
                        </div>
                      ))}
                    </div>

                    {isCash && (
                      <button className="w-full bg-[#C84B31] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-[#C84B31]/90 transition-colors">
                        ✓ Confirmer encaissement — {formatPrice(order.total)}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
