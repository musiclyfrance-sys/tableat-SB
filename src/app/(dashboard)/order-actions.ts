'use server'

import { createAdminClient } from '@/lib/supabase/server'

export async function updateOrderStatusAction(
  orderId: string,
  newStatus: 'preparing' | 'ready' | 'served' | 'paid'
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  // Récupère la table liée à la commande
  const { data: order } = await admin
    .from('orders')
    .select('table_id')
    .eq('id', orderId)
    .single()

  // Met à jour le statut de la commande
  const { error } = await admin
    .from('orders')
    .update({ status: newStatus })
    .eq('id', orderId)

  if (error) return { error: error.message }

  // Met à jour le statut de la table en conséquence
  if (order?.table_id) {
    let tableStatus: string | null = null
    if (newStatus === 'preparing') tableStatus = 'commande_en_cours'
    if (newStatus === 'served')    tableStatus = 'servi_attente_paiement'
    if (newStatus === 'paid')      tableStatus = 'libre'

    if (tableStatus) {
      await admin
        .from('tables')
        .update({ status: tableStatus })
        .eq('id', order.table_id)
    }
  }

  return { success: true }
}
