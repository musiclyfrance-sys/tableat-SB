'use client'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'
import TableCard from '@/components/dashboard/manager/TableCard'
import OrderPanel from '@/components/dashboard/manager/OrderPanel'
import { useRestaurant } from '@/hooks/useRestaurant'
import { useRealtimeTables } from '@/hooks/useRealtimeTables'
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders'
import { useRealtimeServerCalls } from '@/hooks/useRealtimeServerCalls'
import Link from 'next/link'

export default function ManagerPage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''

  const { tables, loading: loadingTables }     = useRealtimeTables(restaurantId)
  const { orders, loading: loadingOrders }     = useRealtimeOrders(restaurantId)
  const { serverCalls, loading: loadingCalls } = useRealtimeServerCalls(restaurantId)

  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)

  const isLoading = loadingRest || loadingTables || loadingOrders || loadingCalls

  const selectedTable  = tables.find((t) => t.id === selectedTableId) ?? null
  // Toutes les commandes actives pour la table sélectionnée (peut en avoir plusieurs)
  const tableOrders    = orders.filter((o) => o.table_id === selectedTableId)
  const pendingCount   = orders.filter((o) => o.status === 'pending').length
  // Total alertes = commandes pending + appels serveur en attente
  const totalAlerts = pendingCount + serverCalls.length

  // Comptages basés sur les statuts dérivés des commandes (pas seulement table.status)
  const tablesWithStatus = tables.map((t) => {
    const tOrders = orders.filter((o) => o.table_id === t.id)
    if (t.status === 'libre' || tOrders.length === 0) return 'libre'
    if (t.status === 'cash_a_encaisser') return 'cash'
    if (tOrders.some((o) => o.status === 'ready')) return 'a_servir'
    if (tOrders.some((o) => o.status === 'preparing')) return 'en_preparation'
    if (tOrders.some((o) => o.status === 'pending')) return 'nouvelle'
    return 'en_cours' // delivered — food at table, waiting for payment
  })

  const statusCounts = {
    libre:          tablesWithStatus.filter((s) => s === 'libre').length,
    nouvelle:       tablesWithStatus.filter((s) => s === 'nouvelle').length,
    en_preparation: tablesWithStatus.filter((s) => s === 'en_preparation').length,
    a_servir:       tablesWithStatus.filter((s) => s === 'a_servir').length,
    en_cours:       tablesWithStatus.filter((s) => s === 'en_cours').length,
    cash:           tablesWithStatus.filter((s) => s === 'cash').length,
  }

  const totalRevenue = orders
    .filter((o) => o.status !== 'pending')
    .reduce((sum, o) => sum + (o.total_amount ?? 0), 0)

  const kpis = [
    { label: 'CA Aujourd\'hui', value: `${totalRevenue.toLocaleString('fr-FR')} MAD`, sub: `${orders.length} commande${orders.length !== 1 ? 's' : ''}` },
    { label: 'Tables actives', value: `${statusCounts.nouvelle + statusCounts.en_preparation + statusCounts.a_servir + statusCounts.en_cours + statusCounts.cash} / ${tables.length}`, sub: `${statusCounts.libre} libre${statusCounts.libre !== 1 ? 's' : ''}` },
    { label: 'En attente',     value: String(pendingCount), sub: `${pendingCount} nouvelle${pendingCount !== 1 ? 's' : ''} commande${pendingCount !== 1 ? 's' : ''}` },
    { label: 'Cash à encaisser', value: String(statusCounts.cash), sub: `table${statusCounts.cash !== 1 ? 's' : ''}` },
  ]

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Plan de salle"
        subtitle="Vue en temps réel"
        pendingAlerts={totalAlerts}
      />

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 md:p-8">

          {/* Chargement */}
          {isLoading && (
            <div className="flex items-center justify-center py-32">
              <svg className="animate-spin w-8 h-8 text-[#C84B31]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            </div>
          )}

          {!isLoading && (
            <>
              {/* KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {kpis.map((kpi, i) => (
                  <div key={i} className="bg-white rounded-2xl px-5 py-4 border border-[#F7F8FA]">
                    <p className="text-xs text-[#99A1AF] font-medium mb-1">{kpi.label}</p>
                    <p className="text-2xl font-black text-[#111828]">{kpi.value}</p>
                    <p className="text-xs mt-1 font-medium text-[#99A1AF]">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* Aucune table */}
              {tables.length === 0 && (
                <div className="bg-white rounded-2xl border border-[#F0F1F3] p-16 text-center">
                  <div className="w-16 h-16 bg-[#F7F8FA] rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18M10 3v18M14 3v18" />
                    </svg>
                  </div>
                  <p className="text-[#111828] font-bold text-lg mb-2">Aucune table configurée</p>
                  <p className="text-sm text-[#99A1AF] mb-6">Commence par créer tes tables et générer les QR codes à coller sur chacune.</p>
                  <Link
                    href="/manager/tables"
                    className="inline-flex items-center gap-2 bg-[#C84B31] text-white px-6 py-3 rounded-2xl text-sm font-bold hover:bg-[#b04229] transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                    Créer mes tables
                  </Link>
                </div>
              )}

              {/* Appels serveur en attente */}
              {serverCalls.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {serverCalls.map((sc) => (
                    <div
                      key={sc.id}
                      className="flex items-center gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 shadow-sm"
                    >
                      <span className="text-lg">🔔</span>
                      <div>
                        <p className="text-sm font-bold text-amber-900 leading-tight">
                          Serveur appelé — {sc.table_name}
                        </p>
                        {sc.guest_name && (
                          <p className="text-xs text-amber-600">{sc.guest_name}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Légende + grille */}
              {tables.length > 0 && (
                <>
                  <div className="flex items-center gap-5 mb-5 flex-wrap">
                    {[
                      { label: `Libre (${statusCounts.libre})`,              dot: 'bg-[#99A1AF]/30' },
                      { label: `Nouvelle (${statusCounts.nouvelle})`,        dot: 'bg-blue-400' },
                      { label: `En prépa. (${statusCounts.en_preparation})`, dot: 'bg-amber-400' },
                      { label: `À servir (${statusCounts.a_servir})`,        dot: 'bg-orange-400' },
                      { label: `En cours (${statusCounts.en_cours})`,        dot: 'bg-emerald-400' },
                      { label: `Cash (${statusCounts.cash})`,                dot: 'bg-[#C84B31]' },
                    ].map((l) => (
                      <div key={l.label} className="flex items-center gap-1.5">
                        <span className={cn('w-2.5 h-2.5 rounded-full', l.dot)} />
                        <span className="text-xs text-[#99A1AF] font-medium">{l.label}</span>
                      </div>
                    ))}
                  </div>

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
                </>
              )}
            </>
          )}
        </div>

        {/* Panneau commande */}
        {selectedTableId && !isLoading && (
          <OrderPanel
            table={selectedTable}
            orders={tableOrders}
            onClose={() => setSelectedTableId(null)}
          />
        )}
      </div>
    </div>
  )
}
