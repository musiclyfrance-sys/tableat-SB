'use client'
import { useState, useEffect } from 'react'
import { cn, formatPrice, formatTimeAgo, ORDER_STATUS } from '@/lib/utils'
import { getNotesForOrder, subscribe, type ServerNote } from '@/lib/serverNotesStore'
import Header from '@/components/dashboard/shell/Header'

type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'paid'

type Customer = {
  name: string
  email: string
}

type OrderRow = {
  id: string
  table: string
  customers: Customer[]
  items: { name: string; qty: number; customer: string }[]
  total: number
  status: OrderStatus
  paymentMethod: 'card' | 'cash' | null
  createdAt: Date
}

function formatDateTime(d: Date) {
  return d.toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

function toInputDate(d: Date) {
  return d.toISOString().split('T')[0]
}

// ── Commandes actives ──────────────────────────────────────────────────────
const ACTIVE_ORDERS: OrderRow[] = [
  {
    id: 'o4', table: 'T5', status: 'pending', paymentMethod: null, total: 232,
    createdAt: new Date(Date.now() - 2 * 60000),
    customers: [
      { name: 'Hamid', email: 'hamid.benali@gmail.com' },
      { name: 'Fatima', email: 'fatima.zohra@outlook.com' },
    ],
    items: [
      { name: 'Brochettes de kefta', qty: 1, customer: 'Hamid' },
      { name: 'Coca-Cola', qty: 1, customer: 'Hamid' },
      { name: 'Spaghetti bolognaise', qty: 1, customer: 'Fatima' },
      { name: 'Jus d\'orange frais', qty: 1, customer: 'Fatima' },
    ],
  },
  {
    id: 'o1', table: 'T1', status: 'preparing', paymentMethod: null, total: 321,
    createdAt: new Date(Date.now() - 12 * 60000),
    customers: [
      { name: 'Karim', email: 'karim.alaoui@gmail.com' },
      { name: 'Nadia', email: 'nadia.tazi@gmail.com' },
    ],
    items: [
      { name: 'Tajine agneau pruneaux', qty: 1, customer: 'Karim' },
      { name: 'Salade marocaine', qty: 1, customer: 'Karim' },
      { name: 'Couscous royal', qty: 1, customer: 'Nadia' },
      { name: 'Eau minérale 1L', qty: 1, customer: 'Nadia' },
    ],
  },
  {
    id: 'o6', table: 'T12', status: 'preparing', paymentMethod: null, total: 235,
    createdAt: new Date(Date.now() - 15 * 60000),
    customers: [
      { name: 'Leila', email: 'leila.senhaji@gmail.com' },
      { name: 'Amine', email: 'amine.chraibi@gmail.com' },
    ],
    items: [
      { name: 'Tajine de légumes', qty: 1, customer: 'Leila' },
      { name: 'Soupe de lentilles', qty: 1, customer: 'Leila' },
      { name: 'Soupe de lentilles', qty: 1, customer: 'Amine' },
      { name: 'Pain marocain', qty: 2, customer: 'Amine' },
    ],
  },
  {
    id: 'o2', table: 'T3', status: 'ready', paymentMethod: null, total: 540,
    createdAt: new Date(Date.now() - 38 * 60000),
    customers: [
      { name: 'Yassine', email: 'yassine.berrada@hotmail.com' },
      { name: 'Salma', email: 'salma.mansouri@gmail.com' },
      { name: 'Omar', email: 'omar.filali@gmail.com' },
    ],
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
    id: 'o3', table: 'T4', status: 'served', paymentMethod: 'cash', total: 195,
    createdAt: new Date(Date.now() - 55 * 60000),
    customers: [
      { name: 'Mehdi', email: 'mehdi.lahrizi@gmail.com' },
      { name: 'Aicha', email: 'aicha.bensaid@gmail.com' },
    ],
    items: [
      { name: 'Pastilla au poulet', qty: 1, customer: 'Mehdi' },
      { name: 'Jus d\'orange frais', qty: 1, customer: 'Mehdi' },
      { name: 'Harira', qty: 1, customer: 'Aicha' },
    ],
  },
]

// ── Historique — multi-jours pour tester le filtre ─────────────────────────
function daysAgo(d: number, h: number, m = 0) {
  const dt = new Date()
  dt.setDate(dt.getDate() - d)
  dt.setHours(h, m, 0, 0)
  return dt
}

const HISTORY_ORDERS: OrderRow[] = [
  // Aujourd'hui
  { id: 'h1', table: 'T2', status: 'paid', paymentMethod: 'card', total: 410, createdAt: daysAgo(0, 12, 15),
    customers: [{ name: 'Kamal', email: 'kamal.douiri@gmail.com' }, { name: 'Siham', email: 'siham.benkirane@gmail.com' }],
    items: [{ name: 'Couscous royal', qty: 1, customer: 'Kamal' }, { name: 'Pastilla au poulet', qty: 1, customer: 'Siham' }, { name: 'Thé à la menthe', qty: 2, customer: 'Kamal' }],
  },
  { id: 'h2', table: 'T6', status: 'paid', paymentMethod: 'cash', total: 270, createdAt: daysAgo(0, 13, 40),
    customers: [{ name: 'Brahim', email: 'brahim.belkadi@yahoo.fr' }],
    items: [{ name: 'Mechoui d\'agneau', qty: 1, customer: 'Brahim' }, { name: 'Harira', qty: 1, customer: 'Brahim' }, { name: 'Eau minérale 1L', qty: 2, customer: 'Brahim' }],
  },
  { id: 'h3', table: 'T9', status: 'paid', paymentMethod: 'card', total: 315, createdAt: daysAgo(0, 14, 5),
    customers: [{ name: 'Nora', email: 'nora.elhaik@gmail.com' }, { name: 'Khalid', email: 'khalid.ouhabi@gmail.com' }],
    items: [{ name: 'Tajine agneau pruneaux', qty: 1, customer: 'Nora' }, { name: 'Brochettes de kefta', qty: 1, customer: 'Khalid' }, { name: 'Jus d\'orange frais', qty: 2, customer: 'Nora' }],
  },
  { id: 'h4', table: 'T11', status: 'paid', paymentMethod: 'card', total: 560, createdAt: daysAgo(0, 19, 30),
    customers: [{ name: 'Souad', email: 'souad.laabidi@gmail.com' }, { name: 'Adil', email: 'adil.fennich@gmail.com' }, { name: 'Meriem', email: 'meriem.bousfiha@gmail.com' }],
    items: [{ name: 'Couscous aux 7 légumes', qty: 1, customer: 'Souad' }, { name: 'Pastilla au poulet', qty: 1, customer: 'Adil' }, { name: 'Tajine de légumes', qty: 1, customer: 'Meriem' }, { name: 'Thé à la menthe', qty: 3, customer: 'Souad' }],
  },
  { id: 'h5', table: 'T7', status: 'paid', paymentMethod: 'cash', total: 185, createdAt: daysAgo(0, 20, 10),
    customers: [{ name: 'Youssef', email: 'youssef.jabri@gmail.com' }],
    items: [{ name: 'Tajine kefta', qty: 1, customer: 'Youssef' }, { name: 'Harira', qty: 1, customer: 'Youssef' }, { name: 'Coca-Cola', qty: 2, customer: 'Youssef' }],
  },
  // Hier
  { id: 'h6', table: 'T3', status: 'paid', paymentMethod: 'card', total: 620, createdAt: daysAgo(1, 13, 20),
    customers: [{ name: 'Rachida', email: 'rachida.kettani@gmail.com' }, { name: 'Saad', email: 'saad.mokhtar@gmail.com' }],
    items: [{ name: 'Mechoui d\'agneau', qty: 2, customer: 'Rachida' }, { name: 'Salade marocaine', qty: 2, customer: 'Saad' }],
  },
  { id: 'h7', table: 'T8', status: 'paid', paymentMethod: 'cash', total: 340, createdAt: daysAgo(1, 20, 45),
    customers: [{ name: 'Imane', email: 'imane.azzouzi@hotmail.com' }, { name: 'Tarik', email: 'tarik.belghiti@gmail.com' }],
    items: [{ name: 'Couscous royal', qty: 1, customer: 'Imane' }, { name: 'Tajine agneau pruneaux', qty: 1, customer: 'Tarik' }],
  },
  // Il y a 2 jours
  { id: 'h8', table: 'T5', status: 'paid', paymentMethod: 'card', total: 490, createdAt: daysAgo(2, 12, 30),
    customers: [{ name: 'Hassan', email: 'hassan.berraho@gmail.com' }],
    items: [{ name: 'Mechoui d\'agneau', qty: 1, customer: 'Hassan' }, { name: 'Harira', qty: 2, customer: 'Hassan' }, { name: 'Thé à la menthe', qty: 2, customer: 'Hassan' }],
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
  const [historyDate, setHistoryDate] = useState<string>(toInputDate(new Date()))
  const [, forceUpdate] = useState(0)

  useEffect(() => {
    const unsub = subscribe(() => forceUpdate((n) => n + 1))
    return unsub
  }, [])

  const activeFiltered = filter === 'all'
    ? ACTIVE_ORDERS
    : ACTIVE_ORDERS.filter((o) => o.status === filter)

  // Filtre historique par date choisie, trié du plus ancien au plus récent
  const historyFiltered = HISTORY_ORDERS
    .filter((o) => toInputDate(o.createdAt) === historyDate)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  const historyTotal = historyFiltered.reduce((s, o) => s + o.total, 0)

  return (
    <div className="flex flex-col min-h-full">
      <Header
        title="Commandes"
        subtitle={`${ACTIVE_ORDERS.filter(o => o.status !== 'served').length} en cours · ${HISTORY_ORDERS.length} dans l'historique`}
      />

      <div className="p-6 md:p-8">

        {/* Onglets */}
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

        {/* ── VUE EN COURS ── */}
        {tab === 'active' && (
          <>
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
                        : 'bg-white border border-[#F7F8FA] text-[#99A1AF] hover:text-[#111828]'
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
            <OrderList orders={activeFiltered} expanded={expanded} setExpanded={setExpanded} />
          </>
        )}

        {/* ── HISTORIQUE ── */}
        {tab === 'history' && (
          <>
            {/* Filtre date */}
            <div className="flex items-center gap-4 mb-5 flex-wrap">
              <div className="flex items-center gap-2 bg-white border border-[#F7F8FA] rounded-xl px-4 py-2.5">
                <svg className="w-4 h-4 text-[#99A1AF] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <input
                  type="date"
                  value={historyDate}
                  max={toInputDate(new Date())}
                  onChange={(e) => setHistoryDate(e.target.value)}
                  className="text-sm text-[#111828] font-semibold focus:outline-none bg-transparent"
                />
              </div>
              {/* Raccourcis rapides */}
              {[
                { label: "Aujourd'hui", offset: 0 },
                { label: 'Hier', offset: 1 },
                { label: 'Il y a 2 j', offset: 2 },
              ].map((sc) => {
                const d = new Date(); d.setDate(d.getDate() - sc.offset)
                const val = toInputDate(d)
                return (
                  <button
                    key={sc.label}
                    onClick={() => setHistoryDate(val)}
                    className={cn(
                      'px-3 py-2 rounded-xl text-xs font-semibold transition-all',
                      historyDate === val
                        ? 'bg-[#111828] text-white'
                        : 'bg-white border border-[#F7F8FA] text-[#99A1AF] hover:text-[#111828]'
                    )}
                  >
                    {sc.label}
                  </button>
                )
              })}
            </div>

            {/* Résumé du jour */}
            {historyFiltered.length > 0 ? (
              <>
                <div className="flex items-center gap-4 mb-5 flex-wrap">
                  <div className="bg-white rounded-xl border border-[#F7F8FA] px-4 py-3 flex items-center gap-3">
                    <span className="text-xs text-[#99A1AF]">{historyFiltered.length} commande{historyFiltered.length > 1 ? 's' : ''}</span>
                    <span className="w-px h-4 bg-[#F7F8FA]" />
                    <span className="text-sm font-black text-[#111828]">{formatPrice(historyTotal)}</span>
                    <span className="text-xs text-[#99A1AF]">encaissés</span>
                  </div>
                  <p className="text-xs text-[#99A1AF]">
                    Du plus ancien au plus récent · {new Date(historyDate + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                </div>
                <OrderList orders={historyFiltered} expanded={expanded} setExpanded={setExpanded} isHistory />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 bg-[#F7F8FA] rounded-full flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <p className="text-[#111828] font-semibold">Aucune commande ce jour-là</p>
                <p className="text-xs text-[#99A1AF] mt-1">Choisissez une autre date</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// ── Composant liste ────────────────────────────────────────────────────────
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

        const byCustomer = order.customers.map((c) => ({
          customer: c,
          items: order.items.filter((i) => i.customer === c.name),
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
              <div className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                isHistory ? 'bg-[#F7F8FA]' : 'bg-[#111828]'
              )}>
                <span className={cn('text-xs font-black', isHistory ? 'text-[#99A1AF]' : 'text-white')}>
                  {order.table}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                  <p className="text-sm font-semibold text-[#111828] truncate max-w-[140px] sm:max-w-none">
                    {order.customers.map(c => c.name).join(', ')}
                  </p>
                  {isCash && <span className="text-[10px] font-bold bg-[#C84B31]/10 text-[#C84B31] px-1.5 py-0.5 rounded-full">💵 Cash</span>}
                  {notes.length > 0 && (
                    <span className="text-[10px] font-semibold bg-amber-50 text-amber-600 border border-amber-200 px-1.5 py-0.5 rounded-full hidden sm:inline">
                      📝 {notes.length}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs text-[#99A1AF]">
                    {order.items.length} plat{order.items.length > 1 ? 's' : ''}
                    {isHistory
                      ? ` · ${order.createdAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
                      : ` · ${formatTimeAgo(order.createdAt.toISOString())}`
                    }
                  </p>
                  {/* Statut visible sur mobile inline sous le nom */}
                  <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full sm:hidden', s?.bg, s?.color)}>
                    {s?.label}
                  </span>
                </div>
              </div>

              {/* Statut — masqué sur mobile (affiché inline ci-dessus) */}
              <span className={cn('text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 hidden sm:inline-flex', s?.bg, s?.color)}>
                {s?.label}
              </span>
              <span className="text-sm font-black text-[#111828] flex-shrink-0">{formatPrice(order.total)}</span>
              <svg className={cn('w-4 h-4 text-[#99A1AF] flex-shrink-0 transition-transform duration-200', isExpanded && 'rotate-180')}
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Détail déplié */}
            {isExpanded && (
              <div className="border-t border-[#F7F8FA] px-6 py-5">

                {/* Horodatage + mode paiement — visible surtout en historique */}
                <div className="flex items-center gap-4 mb-5 flex-wrap">
                  <div className="flex items-center gap-2 bg-[#F7F8FA] rounded-lg px-3 py-2">
                    <svg className="w-3.5 h-3.5 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-xs font-semibold text-[#111828]">{formatDateTime(order.createdAt)}</span>
                  </div>
                  {order.paymentMethod && (
                    <div className="flex items-center gap-2 bg-[#F7F8FA] rounded-lg px-3 py-2">
                      <span className="text-sm">{order.paymentMethod === 'card' ? '💳' : '💵'}</span>
                      <span className="text-xs font-semibold text-[#111828]">
                        {order.paymentMethod === 'card' ? 'Carte bancaire' : 'Cash'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Notes serveur */}
                {notes.length > 0 && (
                  <div className="mb-5 bg-amber-50 border border-amber-200 rounded-xl p-3.5">
                    <p className="text-xs font-bold text-amber-700 mb-2">📝 Notes du serveur</p>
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

                {/* Plats + email par client */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                  {byCustomer.map(({ customer, items }) => (
                    <div key={customer.name} className="bg-[#F7F8FA] rounded-xl p-3.5">
                      {/* Nom + email */}
                      <div className="flex items-center gap-2 mb-2.5">
                        <div className="w-6 h-6 bg-[#111828] rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-[9px] font-bold">{customer.name[0]}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111828] truncate">{customer.name}</p>
                          <p className="text-[10px] text-[#99A1AF] truncate">{customer.email}</p>
                        </div>
                      </div>
                      {/* Plats */}
                      {items.map((item, i) => (
                        <p key={i} className="text-xs text-[#99A1AF]">
                          <span className="text-[#C84B31] font-bold">×{item.qty}</span> {item.name}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Bouton encaissement cash */}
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
