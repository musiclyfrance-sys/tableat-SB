'use server'

import { createAdminClient } from '@/lib/supabase/server'

/**
 * Statuts valides (CHECK constraint DB) :
 * orders.status        : 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'
 * orders.payment_status: 'pending' | 'paid'
 * tables.status        : 'libre' | 'commande_en_cours' | 'servi' | 'cash_a_encaisser'
 *
 * Logique table :
 *   pending   → commande_en_cours  (dès 1ère commande)
 *   preparing → commande_en_cours
 *   ready     → servi              (cuisine a fini, serveur apporte)
 *   delivered → servi              (plat à table, en attente paiement)
 *   cash confirmé / carte payée → libre
 */
export async function updateOrderStatusAction(
  orderId: string,
  newStatus: 'preparing' | 'ready' | 'delivered'
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  const { data: order } = await admin
    .from('orders')
    .select('table_id')
    .eq('id', orderId)
    .single()

  const { error } = await admin
    .from('orders')
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq('id', orderId)

  if (error) return { error: error.message }

  if (order?.table_id) {
    let tableStatus: string | null = null
    if (newStatus === 'preparing') tableStatus = 'commande_en_cours'
    if (newStatus === 'ready')     tableStatus = 'servi'
    if (newStatus === 'delivered') tableStatus = 'servi'

    if (tableStatus) {
      await admin.from('tables').update({ status: tableStatus }).eq('id', order.table_id)
    }
  }

  return { success: true }
}

/**
 * Confirme l'encaissement cash (depuis dashboard serveur ou manager) :
 * 1. Marque TOUTES les commandes de la session comme payées (payment_status = 'paid')
 * 2. Marque tous les order_items comme payés (is_paid = true)
 * 3. Libère la table (status = 'libre')
 * 4. Ferme la session → déclenche le listener Realtime côté client
 *    → le client voit la page "Paiement confirmé"
 */
export async function confirmCashPaymentAction(
  orderId: string
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  // Récupère les infos de la commande
  const { data: order, error: orderErr } = await admin
    .from('orders')
    .select('table_id, session_id, restaurant_id')
    .eq('id', orderId)
    .single()

  if (orderErr || !order) return { error: orderErr?.message ?? 'Commande introuvable' }

  // Toutes les commandes de cette session (il peut y en avoir plusieurs)
  const { data: sessionOrders } = await admin
    .from('orders')
    .select('id')
    .eq('session_id', order.session_id)

  const orderIds: string[] = (sessionOrders ?? []).map((o: any) => o.id)

  // 1. Marquer tous les order_items comme payés
  if (orderIds.length > 0) {
    await admin
      .from('order_items')
      .update({ is_paid: true })
      .in('order_id', orderIds)
  }

  // 2. Marquer toutes les commandes de la session comme payées
  const { error: payErr } = await admin
    .from('orders')
    .update({
      payment_status: 'paid',
      payment_method: 'cash',
      updated_at: new Date().toISOString(),
    })
    .eq('session_id', order.session_id)
    .eq('payment_status', 'pending')

  if (payErr) return { error: payErr.message }

  // 3. Libérer la table
  if (order.table_id) {
    await admin.from('tables').update({ status: 'libre' }).eq('id', order.table_id)
  }

  // 4. Fermer la session → le client Realtime détecte le changement et affiche "Paiement confirmé"
  if (order.session_id) {
    await admin
      .from('sessions')
      .update({ status: 'closed', closed_at: new Date().toISOString() })
      .eq('id', order.session_id)
  }

  return { success: true }
}

/**
 * Clôture de session après paiement CARTE :
 * - Ferme la session (les items sont déjà marqués payés par markItemsPaid)
 * - Libère la table
 * Appelé depuis PaymentView côté client après markItemsPaid.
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
