'use client'
import { useState } from 'react'
import { cn, TABLE_STATUS, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'
import TableCard from '@/components/dashboard/manager/TableCard'
import OrderPanel from '@/components/dashboard/manager/OrderPanel'
import type { Table } from '@/hooks/useRealtimeTables'
import type { Order } from '@/hooks/useRealtimeOrders'

// ── Données mock pour la démo ──────────────────────────────────────────────
const MOCK_TABLES: Table[] = [
  { id: 't1', name: 'T1', capacity: 4, status: 'commande_en_cours', qr_code_url: null },
  { id: 't2', name: 'T2', capacity: 2, status: 'libre', qr_code_url: null },
  { id: 't3', name: 'T3', capacity: 6, status: 'servi_attente_paiement', qr_code_url: null },
  { id: 't4', name: 'T4', capacity: 4, status: 'cash_a_encaisser', qr_code_url: null },
  { id: 't5', name: 'T5', capacity: 2, status: 'commande_en_cours', qr_code_url: null },
  { id: 't6', name: 'T6', capacity: 4, status: 'libre', qr_code_url: null },
  { id: 't7', name: 'T7', capacity: 8, status: 'libre', qr_code_url: null },
  { id: 't8', name: 'T8', capacity: 4, status: 'commande_en_cours', qr_code_url: null },
  { id: 't9', name: 'T9', capacity: 2, status: 'libre', qr_code_url: null },
  { id: 't10', name: 'T10', capacity: 6, status: 'servi_attente_paiement', qr_code_url: null },
  { id: 't11', name: 'T11', capacity: 4, status: 'libre', qr_code_url: null },
  { id: 't12', name: 'T12', capacity: 4, status: 'commande_en_cours', qr_code_url: null },
]

const MOCK_ORDERS: Order[] = [
  {
    // T1 — En préparation, 2 personnes, paiement pas encore choisi
    id: 'o1', table_id: 't1', table_name: 'T1', status: 'preparing',
    payment_method: null, total_amount: 321,
    created_at: new Date(Date.now() - 12 * 60000).toISOString(),
    items: [
      { id: 'i1', dish_name: 'Tajine agneau pruneaux', quantity: 1, unit_price: 120, notes: 'Sans coriandre', customer_name: 'Karim' },
      { id: 'i2', dish_name: 'Salade marocaine', quantity: 1, unit_price: 45, notes: null, customer_name: 'Karim' },
      { id: 'i3', dish_name: 'Couscous royal', quantity: 1, unit_price: 140, notes: null, customer_name: 'Nadia' },
      { id: 'i4', dish_name: 'Eau minérale 1L', quantity: 1, unit_price: 16, notes: null, customer_name: 'Nadia' },
    ],
  },
  {
    // T3 — Prête à servir, 3 personnes, paiement pas encore choisi
    id: 'o2', table_id: 't3', table_name: 'T3', status: 'ready',
    payment_method: null, total_amount: 540,
    created_at: new Date(Date.now() - 38 * 60000).toISOString(),
    items: [
      { id: 'i5', dish_name: 'Couscous royal', quantity: 1, unit_price: 140, notes: null, customer_name: 'Yassine' },
      { id: 'i6', dish_name: 'Harira', quantity: 1, unit_price: 35, notes: 'Bien chaude', customer_name: 'Yassine' },
      { id: 'i7', dish_name: 'Pastilla au poulet', quantity: 1, unit_price: 130, notes: null, customer_name: 'Salma' },
      { id: 'i8', dish_name: 'Harira', quantity: 1, unit_price: 35, notes: null, customer_name: 'Salma' },
      { id: 'i9', dish_name: 'Tajine kefta', quantity: 1, unit_price: 110, notes: null, customer_name: 'Omar' },
      { id: 'i10', dish_name: 'Thé à la menthe', quantity: 3, unit_price: 30, notes: null, customer_name: 'Omar' },
    ],
  },
  {
    // T4 — Cash à encaisser, paiement cash confirmé par le client
    id: 'o3', table_id: 't4', table_name: 'T4', status: 'served',
    payment_method: 'cash', total_amount: 195,
    created_at: new Date(Date.now() - 55 * 60000).toISOString(),
    items: [
      { id: 'i11', dish_name: 'Pastilla au poulet', quantity: 1, unit_price: 130, notes: null, customer_name: 'Mehdi' },
      { id: 'i12', dish_name: 'Jus d\'orange frais', quantity: 1, unit_price: 32, notes: null, customer_name: 'Mehdi' },
      { id: 'i13', dish_name: 'Harira', quantity: 1, unit_price: 33, notes: null, customer_name: 'Aicha' },
    ],
  },
  {
    // T5 — Nouvelle commande reçue, paiement pas encore choisi
    id: 'o4', table_id: 't5', table_name: 'T5', status: 'pending',
    payment_method: null, total_amount: 210,
    created_at: new Date(Date.now() - 2 * 60000).toISOString(),
    items: [
      { id: 'i14', dish_name: 'Brochettes de kefta', quantity: 1, unit_price: 85, notes: null, customer_name: 'Hamid' },
      { id: 'i15', dish_name: 'Coca-Cola', quantity: 1, unit_price: 20, notes: null, customer_name: 'Hamid' },
      { id: 'i16', dish_name: 'Spaghetti bolognaise', quantity: 1, unit_price: 95, notes: 'Peu de sauce', customer_name: 'Fatima' },
      { id: 'i17', dish_name: 'Jus d\'orange frais', quantity: 1, unit_price: 32, notes: null, customer_name: 'Fatima' },
    ],
  },
  {
    // T8 — Confirmée, en cours de préparation, paiement pas choisi
    id: 'o5', table_id: 't8', table_name: 'T8', status: 'confirmed',
    payment_method: null, total_amount: 460,
    created_at: new Date(Date.now() - 8 * 60000).toISOString(),
    items: [
      { id: 'i18', dish_name: 'Mechoui d\'agneau', quantity: 1, unit_price: 180, notes: 'Bien cuit', customer_name: 'Rachid' },
      { id: 'i19', dish_name: 'Bastilla sucrée', quantity: 1, unit_price: 70, notes: null, customer_name: 'Rachid' },
      { id: 'i20', dish_name: 'Mechoui d\'agneau', quantity: 1, unit_price: 180, notes: null, customer_name: 'Zineb' },
      { id: 'i21', dish_name: 'Thé à la menthe', quantity: 1, unit_price: 30, notes: null, customer_name: 'Zineb' },
    ],
  },
  {
    // T12 — En préparation, paiement pas choisi
    id: 'o6', table_id: 't12', table_name: 'T12', status: 'preparing',
    payment_method: null, total_amount: 235,
    created_at: new Date(Date.now() - 15 * 60000).toISOString(),
    items: [
      { id: 'i22', dish_name: 'Tajine de légumes', quantity: 1, unit_price: 95, notes: 'Végétarien', customer_name: 'Leila' },
      { id: 'i23', dish_name: 'Soupe de lentilles', quantity: 1, unit_price: 45, notes: null, customer_name: 'Leila' },
      { id: 'i24', dish_name: 'Soupe de lentilles', quantity: 1, unit_price: 45, notes: null, customer_name: 'Amine' },
      { id: 'i25', dish_name: 'Pain marocain', quantity: 2, unit_price: 25, notes: null, customer_name: 'Amine' },
    ],
  },
  {
    // T10 — Prête, paiement pas encore choisi
    id: 'o7', table_id: 't10', table_name: 'T10', status: 'ready',
    payment_method: null, total_amount: 650,
    created_at: new Date(Date.now() - 45 * 60000).toISOString(),
    items: [
      { id: 'i26', dish_name: 'Couscous aux 7 légumes', quantity: 1, unit_price: 130, notes: null, customer_name: 'Samir' },
      { id: 'i27', dish_name: 'Chorba', quantity: 1, unit_price: 35, notes: null, customer_name: 'Samir' },
      { id: 'i28', dish_name: 'Couscous aux 7 légumes', quantity: 1, unit_price: 130, notes: null, customer_name: 'Houda' },
      { id: 'i29', dish_name: 'Eau pétillante', quantity: 1, unit_price: 20, notes: null, customer_name: 'Houda' },
      { id: 'i30', dish_name: 'Couscous royal', quantity: 1, unit_price: 140, notes: null, customer_name: 'Tariq' },
      { id: 'i31', dish_name: 'Chorba', quantity: 1, unit_price: 35, notes: null, customer_name: 'Tariq' },
      { id: 'i32', dish_name: 'Tajine merguez', quantity: 1, unit_price: 105, notes: null, customer_name: 'Rim' },
      { id: 'i33', dish_name: 'Eau minérale 1L', quantity: 1, unit_price: 16, notes: null, customer_name: 'Rim' },
    ],
  },
]

const KPI_STATS = [
  { label: 'CA ce soir', value: '4 780 MAD', sub: '+12% vs hier', positive: true },
  { label: 'Commandes', value: '23', sub: '7 en cours', positive: null },
  { label: 'Panier moyen', value: '207 MAD', sub: 'Sur 23 couverts', positive: null },
  { label: 'Tables actives', value: '7 / 12', sub: '3 à servir', positive: null },
]

export default function ManagerPage() {
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const [tableStatuses, setTableStatuses] = useState<Record<string, Table['status']>>(
    Object.fromEntries(MOCK_TABLES.map((t) => [t.id, t.status]))
  )

  const tables = MOCK_TABLES.map((t) => ({ ...t, status: tableStatuses[t.id] ?? t.status }))
  const orders = MOCK_ORDERS
  const selectedTable = tables.find((t) => t.id === selectedTableId) ?? null
  const selectedOrder = orders.find((o) => o.table_id === selectedTableId) ?? null
  const pendingCount = orders.filter((o) => o.status === 'pending').length

  const statusCounts = {
    en_cours: tables.filter((t) => t.status === 'commande_en_cours').length,
    a_servir: tables.filter((t) => t.status === 'servi_attente_paiement').length,
    cash: tables.filter((t) => t.status === 'cash_a_encaisser').length,
    libre: tables.filter((t) => t.status === 'libre').length,
  }

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Plan de salle"
        subtitle="Vue en temps réel · Cliquez sur une table pour voir sa commande"
        pendingAlerts={pendingCount}
      />

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 md:p-8">

          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {KPI_STATS.map((kpi, i) => (
              <div key={i} className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
                <p className="text-xs text-[#99A1AF] font-medium mb-1">{kpi.label}</p>
                <p className="text-2xl font-black text-[#111828]">{kpi.value}</p>
                <p className={cn(
                  'text-xs mt-1 font-medium',
                  kpi.positive === true ? 'text-green-500' : 'text-[#99A1AF]'
                )}>{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* Légende */}
          <div className="flex items-center gap-6 mb-6">
            {[
              { label: `En cours (${statusCounts.en_cours})`, dot: 'bg-green-400' },
              { label: `À servir (${statusCounts.a_servir})`, dot: 'bg-orange-400' },
              { label: `Cash (${statusCounts.cash})`, dot: 'bg-[#C84B31]' },
              { label: `Libre (${statusCounts.libre})`, dot: 'bg-[#99A1AF]/30' },
            ].map((l) => (
              <div key={l.label} className="flex items-center gap-1.5">
                <span className={cn('w-2 h-2 rounded-full', l.dot)} />
                <span className="text-xs text-[#99A1AF]">{l.label}</span>
              </div>
            ))}
          </div>

          {/* Grille de tables */}
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {tables.map((table) => (
              <TableCard
                key={table.id}
                table={table}
                orders={orders}
                isSelected={selectedTableId === table.id}
                onClick={() => setSelectedTableId(
                  selectedTableId === table.id ? null : table.id
                )}
              />
            ))}
          </div>

          {/* Alertes actives */}
          {pendingCount > 0 && (
            <div className="mt-8">
              <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-widest mb-3">
                Nouvelles commandes à confirmer
              </p>
              <div className="flex flex-col gap-2">
                {orders.filter((o) => o.status === 'pending').map((o) => (
                  <div key={o.id} className="bg-white border border-[#C84B31]/20 rounded-xl px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-2 h-2 bg-[#C84B31] rounded-full animate-pulse" />
                      <div>
                        <p className="text-sm font-semibold text-[#111828]">{o.table_name}</p>
                        <p className="text-xs text-[#99A1AF]">{o.items.length} plat{o.items.length > 1 ? 's' : ''} · {formatPrice(o.total_amount)}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedTableId(o.table_id)}
                      className="text-xs font-semibold text-[#C84B31] hover:underline"
                    >
                      Voir →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Panneau latéral */}
        {selectedTableId && (
          <OrderPanel
            table={selectedTable}
            order={selectedOrder}
            onClose={() => setSelectedTableId(null)}
          />
        )}
      </div>
    </div>
  )
}
