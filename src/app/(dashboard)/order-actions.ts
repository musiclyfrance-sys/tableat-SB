'use server'

import { createAdminClient } from '@/lib/supabase/server'

/**
 * Statuts valides selon le CHECK constraint DB :
 * orders.status  : 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'
 * orders.payment_status : 'pending' | 'paid'
 * tables.status  : 'libre' | 'commande_en_cours' | 'servi' | 'cash_a_encaisser'
 *
 * Logique table :
 *   pending → commande_en_cours  (dès la création de la commande)
 *   preparing → commande_en_cours
 *   ready → servi                (cuisine a fini, serveur doit apporter)
 *   delivered → servi            (commande livrée, en attente de paiement)
 *   payment_status=paid → libre  (paiement confirmé, table libérée)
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
    if (newStatus === 'ready')     tableStatus = 'servi'   // Cuisine finie → serveur porte le plat
    if (newStatus === 'delivered') tableStatus = 'servi'   // Plat livré → attente de paiement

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
 * Confirme l'encaissement cash :
 * - Marque la commande comme payée (payment_status = 'paid')
 * - Libère la table (status = 'libre')
 * - Ferme la session (status = 'closed')
 */
export async function confirmCashPaymentAction(
  orderId: string
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  const { data: order } = await admin
    .from('orders')
    .select('table_id, session_id')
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

  // Ferme la session
  if (order?.session_id) {
    await admin
      .from('sessions')
      .update({ status: 'closed', closed_at: new Date().toISOString() })
      .eq('id', order.session_id)
  }

  return { success: true }
}

/**
 * Clôture de session après paiement carte :
 * - Ferme la session
 * - Libère la table
 * Appelé côté client (MenuClient) après markItemsPaid réussie.
 */
export async function closeSessionAction(
  sessionId: string,
  tableId: string
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  const { error: sErr } = await admin
    .from('sessions')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('id', sessionId)

  if (sErr) return { error: sErr.message }

  const { error: tErr } = await admin
    .from('tables')
    .update({ status: 'libre' })
    .eq('id', tableId)

  if (tErr) return { error: tErr.message }

  return { success: true }
}
