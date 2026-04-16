'use client'
import { useState, useEffect, useCallback, useTransition } from 'react'
import { cn, formatPrice, formatTimeAgo, ORDER_STATUS } from '@/lib/utils'
import { getNotesForOrder, subscribe, type ServerNote } from '@/lib/serverNotesStore'
import Header from '@/components/dashboard/shell/Header'
import { useRestaurant } from '@/hooks/useRestaurant'
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders'
import { confirmCashPaymentAction, updateOrderStatusAction, rejectOrderAction } from '@/app/(dashboard)/order-actions'
import { createBrowserClient } from '@supabase/ssr'

type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'paid' | 'unpaid'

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

// ── Helper : convertit Order (hook) → OrderRow (UI) ─────────────────────────
function mapOrder(o: import('@/hooks/useRealtimeOrders').Order): OrderRow {
  return {
    id:            o.id,
    table:         o.table_name,
    status:        o.status as OrderStatus,
    paymentMethod: o.payment_method,
    total:         o.total_amount ?? 0,
    createdAt:     new Date(o.created_at),
    // guest_name + guest_email viennent de la session jointe dans useRealtimeOrders
    customers: o.guest_name
      ? [{ name: o.guest_name, email: o.guest_email ?? '' }]
      : [],
    items: o.items.map((i) => ({
      name:     i.dish_name,
      qty:      i.quantity,
      customer: o.guest_name ?? '',
    })),
  }
}


const ACTIVE_FILTERS: (OrderStatus | 'all' | 'cash')[] = ['all', 'pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cash']
const FILTER_LABELS: Record<string, string> = {
  all: 'Toutes', pending: 'À valider', confirmed: 'Confirmée', preparing: 'En préparation', ready: 'À servir', delivered: 'En cours', cash: 'Cash',
}

export default function CommandesPage() {
  const { restaurant } = useRestaurant()
  const restaurantId   = restaurant?.id ?? ''

  // Commandes actives (temps réel)
  const { orders: liveOrders, loading } = useRealtimeOrders(restaurantId)
  const activeOrders: OrderRow[] = liveOrders.map(mapOrder)

  // Historique (commandes payées)
  const [historyOrders, setHistoryOrders] = useState<OrderRow[]>([])
  const [historyDate, setHistoryDate]     = useState<string>(toInputDate(new Date()))

  const fetchHistory = useCallback(async () => {
    if (!restaurantId) return
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const from = historyDate + 'T00:00:00'
    const to   = historyDate + 'T23:59:59'
    const { data } = await (supabase as any)
      .from('orders')
      .select(`id, status, payment_method, total_amount, created_at,
        tables!inner(internal_name, restaurant_id),
        order_items(id, quantity, dish_price, dish_name, note),
        sessions(guest_name, guest_email)`)
      .eq('tables.restaurant_id', restaurantId)
      .eq('payment_status', 'paid')
      .gte('created_at', from)
      .lte('created_at', to)
      .order('created_at')

    if (data) {
      setHistoryOrders((data as any[]).map((o) => {
        const guestName  = o.sessions?.guest_name  ?? null
        const guestEmail = o.sessions?.guest_email ?? ''
        const items = (o.order_items ?? []).map((i: any) => ({
          name: i.dish_name ?? '—', qty: i.quantity, customer: guestName ?? '',
        }))
        // Write-off : payment_status='paid' mais payment_method=null
        // → table libérée manuellement avec addition impayée
        const isWriteOff = o.payment_status === 'paid' && o.payment_method == null
        return {
          id: o.id, table: o.tables?.internal_name ?? '—',
          status: (isWriteOff ? 'unpaid' : 'paid') as OrderStatus,
          paymentMethod: o.payment_method, total: o.total_amount ?? 0,
          createdAt: new Date(o.created_at),
          customers: guestName ? [{ name: guestName, email: guestEmail }] : [],
          items,
        }
      }))
    }
  }, [restaurantId, historyDate])

  useEffect(() => { fetchHistory() }, [fetchHistory])

  const [tab, setTab] = useState<'active' | 'history'>('active')
  const [filter, setFilter] = useState<OrderStatus | 'all' | 'cash'>('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [, forceUpdate] = useState(0)

  useEffect(() => {
    const unsub = subscribe(() => forceUpdate((n) => n + 1))
    return unsub
  }, [])

  const activeFiltered = filter === 'all'
    ? activeOrders
    : filter === 'cash'
      ? activeOrders.filter((o) => o.paymentMethod === 'cash' && (o.status === 'delivered' || o.status === 'ready'))
      : activeOrders.filter((o) => o.status === filter)

  const historyFiltered = historyOrders
  // Revenue réel : on exclut les write-offs (non-payés) du total encaissé
  const historyTotal    = historyFiltered.filter((o) => o.status !== 'unpaid').reduce((s, o) => s + o.total, 0)
  const historyUnpaid   = historyFiltered.filter((o) => o.status === 'unpaid').reduce((s, o) => s + o.total, 0)

  return (
    <div className="flex flex-col min-h-full">
      <Header
        title="Commandes"
        subtitle={loading ? 'Chargement…' : `${activeOrders.filter(o => o.status !== 'delivered').length} en cours · ${historyOrders.length} dans l'historique`}
      />

      <div className="p-6 md:p-8">

        {/* Onglets */}
        <div className="flex items-center gap-1 bg-[#F7F8FA] rounded-xl p-1 w-fit mb-6">
          {([
            { id: 'active', label: 'En cours', count: activeOrders.length },
            { id: 'history', label: 'Historique', count: historyOrders.length },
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
                const count = f === 'all'
                  ? activeOrders.length
                  : f === 'cash'
                    ? activeOrders.filter((o) => o.paymentMethod === 'cash' && (o.status === 'delivered' || o.status === 'ready')).length
                    : activeOrders.filter((o) => o.status === f).length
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
                  {historyUnpaid > 0 && (
                    <div className="bg-red-50 rounded-xl border border-red-200 px-4 py-3 flex items-center gap-3">
                      <span className="text-xs text-red-600 font-semibold">💸 Pertes</span>
                      <span className="w-px h-4 bg-red-200" />
                      <span className="text-sm font-black text-red-700">{formatPrice(historyUnpaid)}</span>
                      <span className="text-xs text-red-500">non payés</span>
                    </div>
                  )}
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
  const [isPending, startTransition] = useTransition()
  return (
    <div className="flex flex-col gap-3">
      {orders.length === 0 && (
        <div className="text-center py-12 text-[#99A1AF] text-sm">Aucune commande</div>
      )}
      {orders.map((order) => {
        const isExpanded = expanded === order.id
        const s = ORDER_STATUS[order.status]
        // "Cash à encaisser" : commande livrée (status delivered) en attente de paiement cash
        // OU commande avec payment_method cash et payment_status pending
        const isCash = order.paymentMethod === 'cash' && (order.status === 'delivered' || order.status === 'ready')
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
                  {isCash && <span className="text-[10px] font-bold bg-[#C84B31]/10 text-[#C84B31] px-1.5 py-0.5 rounded-full">💵 Cash à encaisser</span>}
                  {!isHistory && order.paymentMethod === 'card' && (
                    <span className="text-[10px] font-bold bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-full">✅ 💳 Payé</span>
                  )}
                  {!isHistory && order.paymentMethod === 'cash' && !isCash && order.status !== 'delivered' && (
                    <span className="text-[10px] font-bold bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-full">✅ 💵 Cash encaissé</span>
                  )}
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
                  {order.status === 'unpaid' && (
                    <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      <span className="text-sm">💸</span>
                      <span className="text-xs font-semibold text-red-700">
                        Addition non réglée — table libérée manuellement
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
                  <button
                    disabled={isPending}
                    onClick={() => startTransition(async () => {
                      // Marque payment_status = 'paid' et libère la table (pas orders.status)
                      await confirmCashPaymentAction(order.id)
                    })}
                    className="w-full bg-[#C84B31] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-[#C84B31]/90 disabled:opacity-50 transition-colors"
                  >
                    ✓ Confirmer encaissement — {formatPrice(order.total)}
                  </button>
                )}

                {/* Boutons Accepter / Refuser pour commandes en attente de validation */}
                {order.status === 'pending' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      disabled={isPending}
                      onClick={() => startTransition(async () => {
                        await updateOrderStatusAction(order.id, 'confirmed')
                      })}
                      className="py-2.5 rounded-xl text-sm font-semibold bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      Accepter
                    </button>
                    <button
                      disabled={isPending}
                      onClick={() => {
                        if (confirm('Refuser cette commande ? Elle sera supprimée définitivement.')) {
                          startTransition(async () => {
                            await rejectOrderAction(order.id)
                          })
                        }
                      }}
                      className="py-2.5 rounded-xl text-sm font-semibold bg-white border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Refuser
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
