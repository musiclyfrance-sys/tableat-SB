'use server'

import { createAdminClient } from '@/lib/supabase/server'

/**
 * Statuts valides selon le CHECK constraint DB :
 * orders.status  : 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'
 * orders.payment_status : 'pending' | 'paid'
 *
 * NB : 'served' et 'paid' ne sont PAS des valeurs valides pour orders.status.
 *      Pour marquer une commande comme livrée → status = 'delivered'
 *      Pour marquer une commande comme payée → payment_status = 'paid'
 */
export async function updateOrderStatusAction(
  orderId: string,
  newStatus: 'preparing' | 'ready' | 'delivered'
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
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq('id', orderId)

  if (error) return { error: error.message }

  // Met à jour le statut de la table en conséquence
  if (order?.table_id) {
    let tableStatus: string | null = null
    if (newStatus === 'preparing') tableStatus = 'commande_en_cours'
    // 'delivered' = commande livrée mais pas encore payée → statut table servi_attente_paiement
    if (newStatus === 'delivered') tableStatus = 'servi_attente_paiement'

    if (tableStatus) {
      await admin
        .from('tables')
        .update({ status: tableStatus })
        .eq('id', order.table_id)
    }
  }

  return { success: true }
}

/**
 * Confirme l'encaissement cash : marque la commande comme payée (payment_status = 'paid')
 * et libère la table. Ne touche PAS à orders.status.
 */
export async function confirmCashPaymentAction(
  orderId: string
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  const { data: order } = await admin
    .from('orders')
    .select('table_id')
    .eq('id', orderId)
    .single()

  const { error } = await admin
    .from('orders')
    .update({
      payment_status: 'paid',
      payment_method: 'cash',
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)

  if (error) return { error: error.message }

  // Libère la table
  if (order?.table_id) {
    await admin
      .from('tables')
      .update({ status: 'libre' })
      .eq('id', order.table_id)
  }

  return { success: true }
}
