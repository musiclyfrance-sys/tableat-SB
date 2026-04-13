'use client'
import { useState, useEffect } from 'react'
import { cn, formatPrice, formatTimeAgo, ORDER_STATUS } from '@/lib/utils'
import { getNotesForOrder, subscribe, type ServerNote } from '@/lib/serverNotesStore'
import Header from '@/components/dashboard/shell/Header'

type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'paid'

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

// Commandes actives
const ACTIVE_ORDERS: OrderRow[] = [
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

// Historique — commandes passées / payées
const HISTORY_ORDERS: OrderRow[] = [
  {
    id: 'h1', table: 'T2', status: 'paid', paymentMethod: 'card', total: 410,
    createdAt: new Date(Date.now() - 2 * 3600000), customers: ['Kamal', 'Siham'],
    items: [
      { name: 'Couscous royal', qty: 1, customer: 'Kamal' },
      { name: 'Pastilla au poulet', qty: 1, customer: 'Siham' },
      { name: 'Thé à la menthe', qty: 2, customer: 'Kamal' },
    ],
  },
  {
    id: 'h2', table: 'T6', status: 'paid', paymentMethod: 'cash', total: 270,
    createdAt: new Date(Date.now() - 3 * 3600000), customers: ['Brahim'],
    items: [
      { name: 'Mechoui d\'agneau', qty: 1, customer: 'Brahim' },
      { name: 'Harira', qty: 1, customer: 'Brahim' },
      { name: 'Eau minérale 1L', qty: 2, customer: 'Brahim' },
    ],
  },
  {
    id: 'h3', table: 'T9', status: 'paid', paymentMethod: 'card', total: 315,
    createdAt: new Date(Date.now() - 4.5 * 3600000), customers: ['Nora', 'Khalid'],
    items: [
      { name: 'Tajine agneau pruneaux', qty: 1, customer: 'Nora' },
      { name: 'Brochettes de kefta', qty: 1, customer: 'Khalid' },
      { name: 'Jus d\'orange frais', qty: 2, customer: 'Nora' },
    ],
  },
  {
    id: 'h4', table: 'T11', status: 'paid', paymentMethod: 'card', total: 560,
    createdAt: new Date(Date.now() - 6 * 3600000), customers: ['Souad', 'Adil', 'Meriem'],
    items: [
      { name: 'Couscous aux 7 légumes', qty: 1, customer: 'Souad' },
      { name: 'Pastilla au poulet', qty: 1, customer: 'Adil' },
      { name: 'Tajine de légumes', qty: 1, customer: 'Meriem' },
      { name: 'Thé à la menthe', qty: 3, customer: 'Souad' },
    ],
  },
]

const ACTIVE_FILTERS: (OrderStatus | 'all')[] = ['all', 'pending', 'preparing', 'ready', 'served']
const FILTER_LABELS: Record<string, string> = {
  all: 'Toutes', pending: 'Nouvelles', preparing: 'En préparation', ready: 'Prêtes', served: 'Servies',
}

export default function CommandesPage() {
  const [tab, setTab] = useState<'active' | 'history'>('active')
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [, forceUpdate] = useState(0)  // re-render quand le store de notes change

  // S'abonner aux nouvelles notes du serveur
  useEffect(() => {
    const unsub = subscribe(() => forceUpdate((n) => n + 1))
    return unsub
  }, [])

  const activeFiltered = filter === 'all'
    ? ACTIVE_ORDERS
    : ACTIVE_ORDERS.filter((o) => o.status === filter)

  return (
    <div className="flex flex-col min-h-full">
      <Header
        title="Commandes"
        subtitle={`${ACTIVE_ORDERS.filter(o => o.status !== 'served').length} en cours · ${HISTORY_ORDERS.length} dans l'historique`}
      />

      <div className="p-6 md:p-8">

        {/* Onglets En cours / Historique */}
        <div className="flex items-center gap-1 bg-[#F7F8FA] rounded-xl p-1 w-fit mb-6">
          {([
            { id: 'active', label: 'En cours', count: ACTIVE_ORDERS.length },
            { id: 'history', label: 'Historique', count: HISTORY_ORDERS.length },
          ] as const).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150',
                tab === t.id ? 'bg-white text-[#111828] shadow-sm' : 'text-[#99A1AF] hover:text-[#111828]'
              )}
            >
              {t.label}
              <span className={cn(
                'px-1.5 py-0.5 rounded-full text-[10px] font-bold',
                tab === t.id ? 'bg-[#C84B31]/10 text-[#C84B31]' : 'bg-[#99A1AF]/10 text-[#99A1AF]'
              )}>{t.count}</span>
            </button>
          ))}
        </div>

        {/* Vue ACTIVE */}
        {tab === 'active' && (
          <>
            {/* Filtres statut */}
            <div className="flex items-center gap-2 mb-5 flex-wrap">
              {ACTIVE_FILTERS.map((f) => {
                const count = f === 'all' ? ACTIVE_ORDERS.length : ACTIVE_ORDERS.filter((o) => o.status === f).length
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

            <OrderList
              orders={activeFiltered}
              expanded={expanded}
              setExpanded={setExpanded}
            />
          </>
        )}

        {/* Vue HISTORIQUE */}
        {tab === 'history' && (
          <>
            <p className="text-xs text-[#99A1AF] mb-5">
              Commandes clôturées et payées ce soir · Total encaissé : <span className="font-bold text-[#111828]">{formatPrice(HISTORY_ORDERS.reduce((s, o) => s + o.total, 0))}</span>
            </p>
            <OrderList
              orders={HISTORY_ORDERS}
              expanded={expanded}
              setExpanded={setExpanded}
              isHistory
            />
          </>
        )}
      </div>
    </div>
  )
}

// ── Composant liste d'ordres réutilisable ──────────────────────────────────
function OrderList({
  orders, expanded, setExpanded, isHistory = false,
}: {
  orders: OrderRow[]
  expanded: string | null
  setExpanded: (id: string | null) => void
  isHistory?: boolean
}) {
  return (
    <div className="flex flex-col gap-3">
      {orders.length === 0 && (
        <div className="text-center py-12 text-[#99A1AF] text-sm">Aucune commande</div>
      )}
      {orders.map((order) => {
        const isExpanded = expanded === order.id
        const s = ORDER_STATUS[order.status]
        const isCash = order.paymentMethod === 'cash' && order.status === 'served'
        const notes = getNotesForOrder(order.id)

        const byCustomer = order.customers.map((name) => ({
          name,
          items: order.items.filter((i) => i.customer === name),
        }))

        return (
          <div key={order.id} className={cn(
            'bg-white rounded-2xl border overflow-hidden transition-all duration-200',
            isCash ? 'border-[#C84B31]/20' : 'border-[#F7F8FA]'
          )}>
            {/* Ligne principale */}
            <button
              onClick={() => setExpanded(isExpanded ? null : order.id)}
              className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#F7F8FA]/50 transition-colors text-left"
            >
              {/* Table */}
              <div className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                isHistory ? 'bg-[#F7F8FA]' : 'bg-[#111828]'
              )}>
                <span className={cn('text-xs font-black', isHistory ? 'text-[#99A1AF]' : 'text-white')}>
                  {order.table}
                </span>
              </div>

              {/* Clients + meta */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <p className="text-sm font-semibold text-[#111828]">{order.customers.join(', ')}</p>
                  {isCash && <span className="text-[10px] font-bold bg-[#C84B31]/10 text-[#C84B31] px-2 py-0.5 rounded-full">💵 Cash à encaisser</span>}
                  {notes.length > 0 && (
                    <span className="text-[10px] font-semibold bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full">
                      📝 {notes.length} note{notes.length > 1 ? 's' : ''} serveur
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#99A1AF]">
                  {order.items.length} plat{order.items.length > 1 ? 's' : ''} · {formatTimeAgo(order.createdAt.toISOString())}
                  {isHistory && ` · ${order.paymentMethod === 'card' ? '💳 Carte' : '💵 Cash'}`}
                </p>
              </div>

              {/* Statut */}
              <span className={cn('text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0', s?.bg, s?.color)}>
                {s?.label}
              </span>

              {/* Total */}
              <span className="text-sm font-black text-[#111828] flex-shrink-0">{formatPrice(order.total)}</span>

              {/* Chevron */}
              <svg className={cn('w-4 h-4 text-[#99A1AF] flex-shrink-0 transition-transform duration-200', isExpanded && 'rotate-180')}
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Détail déplié */}
            {isExpanded && (
              <div className="border-t border-[#F7F8FA] px-6 py-4">

                {/* Notes serveur */}
                {notes.length > 0 && (
                  <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-3.5">
                    <p className="text-xs font-bold text-amber-700 mb-2 flex items-center gap-1.5">
                      <span>📝</span> Notes du serveur
                    </p>
                    <div className="flex flex-col gap-2">
                      {notes.map((note: ServerNote) => (
                        <div key={note.id} className="flex items-start gap-2">
                          <span className="text-amber-400 text-xs mt-0.5 flex-shrink-0">›</span>
                          <div>
                            <p className="text-xs text-amber-800 italic">"{note.text}"</p>
                            <p className="text-[10px] text-amber-500 mt-0.5">
                              {note.author} · {formatTimeAgo(note.timestamp.toISOString())}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Plats par client */}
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
  )
}
