'use server'

import { createAdminClient } from '@/lib/supabase/server'

type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'

/**
 * Statuts valides (CHECK constraint DB) :
 * orders.status        : 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'
 * order_items.status   : idem (migration 010, par plat)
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

/**
 * Helper interne — cascade des effets de bord après un changement de statut.
 *
 * Met à jour :
 *   - tables.status (selon nouveau orders.status)
 *   - payment_status de la commande si tous les items sont payés ET livrés
 *   - ferme les sessions + libère la table quand tout est réglé
 *   - gère le cas "paiement anticipé" (session déjà fermée, cuisine finit)
 *
 * NE MET PAS À JOUR orders.status lui-même : c'est au caller (ou au trigger DB
 * qui se déclenche sur order_items) de s'en charger.
 */
async function applyOrderStatusCascade(
  admin: any,
  orderId: string,
  newStatus: OrderStatus,
): Promise<void> {
  const { data: order } = await admin
    .from('orders')
    .select('table_id, session_id')
    .eq('id', orderId)
    .single()

  if (!order?.table_id) return

  // ── Table status ──────────────────────────────────────────────────────────
  let tableStatus: string | null = null
  if (newStatus === 'confirmed' || newStatus === 'preparing') tableStatus = 'commande_en_cours'
  if (newStatus === 'ready' || newStatus === 'delivered') tableStatus = 'servi'
  if (tableStatus) {
    await admin.from('tables').update({ status: tableStatus }).eq('id', order.table_id)
  }

  if (newStatus !== 'delivered') return

  // ── Delivered — branche 1 : items déjà payés → finaliser payment_status ────
  const { data: items } = await admin
    .from('order_items')
    .select('is_paid')
    .eq('order_id', orderId)

  const allItemsPaid =
    (items ?? []).length > 0 &&
    (items ?? []).every((i: any) => i.is_paid === true)

  if (allItemsPaid) {
    const { data: curOrder } = await admin
      .from('orders')
      .select('payment_status')
      .eq('id', orderId)
      .maybeSingle()

    if (curOrder?.payment_status === 'pending') {
      await admin
        .from('orders')
        .update({ payment_status: 'paid', updated_at: new Date().toISOString() })
        .eq('id', orderId)
    }

    // Toutes les commandes de la table livrées+payées ? → libérer la table
    const { data: tableOrders } = await admin
      .from('orders')
      .select('id, status, payment_status')
      .eq('table_id', order.table_id)
      .in('status', ['pending', 'confirmed', 'preparing', 'ready', 'delivered'])

    const allSettled =
      (tableOrders ?? []).length > 0 &&
      (tableOrders ?? []).every((o: any) =>
        o.id === orderId ? true : o.status === 'delivered' && o.payment_status === 'paid'
      )

    if (allSettled) {
      await admin.from('tables').update({ status: 'libre' }).eq('id', order.table_id)
      await admin
        .from('sessions')
        .update({ status: 'closed', closed_at: new Date().toISOString() })
        .eq('table_id', order.table_id)
        .eq('status', 'active')
    }
  }

  // ── Delivered — branche 2 : paiement anticipé (session déjà fermée) ───────
  if (order.session_id) {
    const { data: session } = await admin
      .from('sessions')
      .select('status')
      .eq('id', order.session_id)
      .single()

    if (session?.status === 'closed') {
      const { data: tableOrders } = await admin
        .from('orders')
        .select('id, status, payment_status')
        .eq('table_id', order.table_id)
        .in('status', ['pending', 'confirmed', 'preparing', 'ready', 'delivered'])

      const allDelivered = (tableOrders ?? []).every(
        (o: any) => (o.id === orderId ? true : o.status === 'delivered')
      )

      if (allDelivered && (tableOrders ?? []).length > 0) {
        const unpaidIds = (tableOrders ?? [])
          .filter((o: any) => o.payment_status === 'pending')
          .map((o: any) => o.id)
        if (unpaidIds.length > 0) {
          await admin.from('order_items').update({ is_paid: true }).in('order_id', unpaidIds)
          await admin
            .from('orders')
            .update({ payment_status: 'paid', updated_at: new Date().toISOString() })
            .in('id', unpaidIds)
        }
        await admin.from('tables').update({ status: 'libre' }).eq('id', order.table_id)
      }
    }
  }
}

/**
 * Change le statut de TOUTE une commande d'un coup.
 *
 * Depuis la migration 010 : cascade sur tous les items pour garder cohérence
 * entre orders.status et order_items.status. Sans ça, le trigger DB pourrait
 * ramener orders.status en arrière à la prochaine modif d'item.
 */
export async function updateOrderStatusAction(
  orderId: string,
  newStatus: 'confirmed' | 'preparing' | 'ready' | 'delivered'
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  // 1. Cascade à tous les items (le trigger DB va recalculer orders.status
  //    et aboutir au même newStatus car tous les items partagent ce statut).
  await admin
    .from('order_items')
    .update({ status: newStatus })
    .eq('order_id', orderId)

  // 2. UPDATE explicite orders.status — sécurité au cas où la commande n'a
  //    aucun item (cas dégénéré où le trigger n'aurait rien à recalculer).
  const { error } = await admin
    .from('orders')
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq('id', orderId)

  if (error) return { error: error.message }

  // 3. Effets de bord (tables/sessions/paiements)
  await applyOrderStatusCascade(admin, orderId, newStatus)

  return { success: true }
}

/**
 * Change le statut d'UN SEUL plat (migration 010).
 *
 * Cas d'usage : en cuisine, le chef coche l'entrée 'ready' pendant que le plat
 * reste 'preparing'. Le trigger DB recalcule orders.status = min(items.status),
 * donc la commande globale reste 'preparing' tant qu'il reste un item en cours.
 *
 * Quand tous les items d'une commande atteignent le même statut, orders.status
 * bascule → on applique les effets de bord normaux (table, session, paiement).
 */
export async function updateOrderItemStatusAction(
  itemId: string,
  newStatus: 'preparing' | 'ready' | 'delivered'
): Promise<{ success?: boolean; error?: string; orderStatus?: OrderStatus }> {
  const admin = createAdminClient() as any

  // 1. Retrouver la commande parente
  const { data: item, error: getErr } = await admin
    .from('order_items')
    .select('order_id')
    .eq('id', itemId)
    .single()
  if (getErr || !item) return { error: getErr?.message ?? 'Plat introuvable' }

  // 2. MAJ du statut de l'item — le trigger DB met à jour orders.status tout seul
  const { error: upErr } = await admin
    .from('order_items')
    .update({ status: newStatus })
    .eq('id', itemId)
  if (upErr) return { error: upErr.message }

  // 3. Relire orders.status (post-trigger) pour appliquer les effets de bord
  const { data: updatedOrder } = await admin
    .from('orders')
    .select('status')
    .eq('id', item.order_id)
    .single()

  const aggregated: OrderStatus | undefined = updatedOrder?.status

  if (aggregated) {
    await applyOrderStatusCascade(admin, item.order_id, aggregated)
  }

  return { success: true, orderStatus: aggregated }
}

/**
 * Confirme l'encaissement cash (depuis dashboard serveur ou manager).
 *
 * ⚠️ NIVEAU TABLE (pas session) : si 2 personnes sont à la même table et qu'une
 * paie pour les deux, TOUTES les commandes impayées de la table sont confirmées.
 *
 * Cas A — cuisine a déjà terminé (tous statuts delivered/ready) :
 *   → payment_status='paid', table='libre', TOUTES les sessions de la table fermées
 *
 * Cas B — cuisine prépare encore (pending/preparing) :
 *   → payment_method='cash' sur toutes les commandes de la table
 *   → TOUTES les sessions de la table fermées → chaque client voit "Paiement confirmé"
 *   → table reste occupée pour la cuisine
 *   → updateOrderStatusAction('delivered') finalise quand le dernier plat est livré
 */
export async function confirmCashPaymentAction(
  orderId: string
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  // 1. Infos de la commande (on a besoin du table_id uniquement)
  const { data: order, error: orderErr } = await admin
    .from('orders')
    .select('table_id, session_id, restaurant_id')
    .eq('id', orderId)
    .single()

  if (orderErr || !order) return { error: orderErr?.message ?? 'Commande introuvable' }

  // 2. TOUTES les commandes impayées de la TABLE (pas juste la session)
  //    → si 2 personnes à table, les 2 sont couvertes par un seul encaissement
  //
  //    ⚠️ On EXCLUT les commandes déjà payées par carte (items.is_paid=true
  //    partout) dont seul payment_status='pending' traîne parce que la cuisine
  //    n'a pas fini. Sans ce filtre, confirmCashPaymentAction écrasait
  //    payment_method='card' → 'cash' sur ces commandes (faux sur les rapports).
  const { data: allPendingOrders } = await admin
    .from('orders')
    .select('id, status, payment_status, payment_method, order_items(is_paid)')
    .eq('table_id', order.table_id)
    .eq('payment_status', 'pending')

  const tableOrders = (allPendingOrders ?? []).filter((o: any) => {
    const items = o.order_items ?? []
    const allItemsPaid = items.length > 0 && items.every((i: any) => i.is_paid === true)
    // Déjà payée par carte : tous items is_paid=true + payment_method='card' fixé
    // → on ne veut PAS la retoucher (le cascade sur delivery finalisera)
    return !(allItemsPaid && o.payment_method === 'card')
  })

  const orderIds: string[] = tableOrders.map((o: any) => o.id)

  // 3. Cuisine (ou service) encore en cours ?
  // On inclut 'ready' : plat prêt en cuisine mais pas encore apporté par le
  // serveur = service non terminé. Sans ça, on finalisait payment_status='paid'
  // trop tôt, la commande disparaissait du realtime (filtré payment_status)
  // et le plat ready restait bloqué (6 cas observés en prod sur 7 jours).
  const stillPreparing = tableOrders.some(
    (o: any) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status)
  )

  if (stillPreparing) {
    // ── Cas B : paiement encaissé avant que la cuisine ait terminé ──
    // Marquer toutes les commandes de la table : payment_method='cash'
    // ET items.is_paid=true → quand la cuisine livrera le dernier plat, la
    // cascade (applyOrderStatusCascade) détectera allItemsPaid=true et passera
    // automatiquement payment_status='paid'. Sans ça la commande resterait
    // coincée en "pending" même après livraison.
    if (orderIds.length > 0) {
      await admin
        .from('order_items')
        .update({ is_paid: true })
        .in('order_id', orderIds)

      await admin
        .from('orders')
        .update({ payment_method: 'cash', updated_at: new Date().toISOString() })
        .in('id', orderIds)
    }

    // Fermer TOUTES les sessions actives de la table
    // → chaque client (même si 2 personnes) voit "Paiement confirmé"
    await admin
      .from('sessions')
      .update({ status: 'closed', closed_at: new Date().toISOString() })
      .eq('table_id', order.table_id)
      .eq('status', 'active')

    // Marquer TOUS les server_calls cash pending de la table comme 'handled'
    // → l'alerte "Cash à encaisser" disparaît automatiquement côté Vue Serveur.
    // (règle A : c'est le manager qui encaisse, pas le serveur)
    await admin
      .from('server_calls')
      .update({ status: 'handled', handled_at: new Date().toISOString() })
      .eq('table_id', order.table_id)
      .eq('reason', 'payment_cash')
      .eq('status', 'pending')

    // Garder la table active pour que la cuisine continue à travailler
    if (order.table_id) {
      await admin.from('tables').update({ status: 'commande_en_cours' }).eq('id', order.table_id)
    }

    return { success: true }
  }

  // ── Cas A : tout est prêt/livré → paiement complet immédiat ──

  // 1. Marquer tous les order_items comme payés
  if (orderIds.length > 0) {
    await admin
      .from('order_items')
      .update({ is_paid: true })
      .in('order_id', orderIds)
  }

  // 2. Marquer toutes les commandes impayées de la table comme payées
  const { error: payErr } = await admin
    .from('orders')
    .update({
      payment_status: 'paid',
      payment_method: 'cash',
      updated_at: new Date().toISOString(),
    })
    .in('id', orderIds)

  if (payErr) return { error: payErr.message }

  // 3. Libérer la table
  if (order.table_id) {
    await admin.from('tables').update({ status: 'libre' }).eq('id', order.table_id)
  }

  // 4. Fermer TOUTES les sessions actives de la table
  // → tous les clients présents voient "Paiement confirmé" en temps réel
  await admin
    .from('sessions')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('table_id', order.table_id)
    .eq('status', 'active')

  // 5. Marquer TOUS les server_calls cash pending de la table comme 'handled'
  // → l'alerte "Cash à encaisser" disparaît automatiquement côté Vue Serveur.
  // (règle A : c'est le manager qui encaisse, pas le serveur)
  await admin
    .from('server_calls')
    .update({ status: 'handled', handled_at: new Date().toISOString() })
    .eq('table_id', order.table_id)
    .eq('reason', 'payment_cash')
    .eq('status', 'pending')

  return { success: true }
}

/**
 * Clôture de session après paiement CARTE.
 * - Ferme toujours la session → le client voit le TrackingView
 * - Libère la table UNIQUEMENT si la cuisine a terminé
 * - Si cuisine encore en prépa → table reste commande_en_cours
 *   → updateOrderStatusAction libère quand tout est livré
 */
export async function closeSessionAction(
  sessionId: string,
  tableId: string
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  // 1. Fermer la session
  const { error: sErr } = await admin
    .from('sessions')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('id', sessionId)

  if (sErr) return { error: sErr.message }

  // 1.b Marquer les server_calls pending de cette session comme handled.
  // Sans ce cleanup, un client qui a cliqué "Cash" puis changé d'avis
  // pour payer par carte laisse un server_call 'payment_cash' bloqué
  // → alerte fantôme coincée dans la Vue Serveur.
  await admin
    .from('server_calls')
    .update({ status: 'handled', handled_at: new Date().toISOString() })
    .eq('session_id', sessionId)
    .eq('status', 'pending')

  // 2. Cuisine encore en train de préparer ?
  const { data: sessionOrders } = await admin
    .from('orders')
    .select('id, status')
    .eq('session_id', sessionId)

  const stillPreparing = (sessionOrders ?? []).some(
    (o: any) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status)
  )

  if (stillPreparing) {
    // ── Mes commandes sont encore en cuisine ──
    // Remettre payment_status='pending' (markItemsPaid le gère déjà, double sécurité)
    const ids = (sessionOrders ?? [])
      .filter((o: any) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status))
      .map((o: any) => o.id)
    if (ids.length > 0) {
      await admin
        .from('orders')
        .update({ payment_status: 'pending' })
        .in('id', ids)
    }
    await admin.from('tables').update({ status: 'commande_en_cours' }).eq('id', tableId)
    return { success: true }
  }

  // ── Mes commandes sont toutes livrées. Mais avant de libérer la table,
  //    vérifier qu'AUCUNE autre session active n'est encore là et qu'AUCUNE
  //    autre commande impayée ne traîne (ex : mon pote n'a pas encore payé).
  //    Sans ce check, le système libérait la table alors que mon pote
  //    avait encore 100 MAD à régler → incohérence dashboard + bouton
  //    "Libérer la table" caché côté manager.

  const { data: otherActiveSessions } = await admin
    .from('sessions')
    .select('id')
    .eq('table_id', tableId)
    .eq('status', 'active')
    .neq('id', sessionId)

  const { data: otherUnpaidOrders } = await admin
    .from('orders')
    .select('id, status')
    .eq('table_id', tableId)
    .eq('payment_status', 'pending')

  const hasOtherActive = (otherActiveSessions ?? []).length > 0
  const hasOtherUnpaid = (otherUnpaidOrders ?? []).length > 0

  if (!hasOtherActive && !hasOtherUnpaid) {
    // Rien ni personne d'autre sur la table → vraiment libre
    await admin.from('tables').update({ status: 'libre' }).eq('id', tableId)
  } else {
    // Quelqu'un d'autre est encore là ou a encore à payer
    // → statut 'servi' si cuisine finie, 'commande_en_cours' sinon
    const kitchenStillWorking = (otherUnpaidOrders ?? []).some(
      (o: any) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status)
    )
    const tableStatus = kitchenStillWorking ? 'commande_en_cours' : 'servi'
    await admin.from('tables').update({ status: tableStatus }).eq('id', tableId)
  }

  return { success: true }
}

/**
 * Refuse une commande qui n'a pas encore été acceptée par le manager.
 * Supprime la commande + ses items. Si c'était la dernière commande de la table,
 * la table repasse en 'libre'.
 * Ne peut être appelée que sur une commande en statut 'pending'.
 */
export async function rejectOrderAction(
  orderId: string
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  const { data: order, error: getErr } = await admin
    .from('orders')
    .select('id, status, table_id, session_id')
    .eq('id', orderId)
    .single()

  if (getErr || !order) return { error: getErr?.message ?? 'Commande introuvable' }
  if (order.status !== 'pending') {
    return { error: 'Cette commande ne peut plus être refusée (déjà acceptée)' }
  }

  // 1. Supprimer les items
  await admin.from('order_items').delete().eq('order_id', orderId)

  // 2. Supprimer la commande
  const { error: delErr } = await admin.from('orders').delete().eq('id', orderId)
  if (delErr) return { error: delErr.message }

  // 3. Vérifier s'il reste des commandes actives pour cette table
  if (order.table_id) {
    const { data: remaining } = await admin
      .from('orders')
      .select('id')
      .eq('table_id', order.table_id)
      .eq('payment_status', 'pending')

    if (!remaining || remaining.length === 0) {
      // Aucune commande active → libérer la table
      await admin.from('tables').update({ status: 'libre' }).eq('id', order.table_id)
      // Fermer la session si elle existe encore
      if (order.session_id) {
        await admin
          .from('sessions')
          .update({ status: 'closed', closed_at: new Date().toISOString() })
          .eq('id', order.session_id)
      }
    }
  }

  return { success: true }
}

/**
 * Renseigne l'email d'une session après paiement.
 * Appelée depuis l'écran de confirmation quand le client clique sur
 * "Recevoir la facture par mail".
 *
 * Validation email basique côté serveur + trim/lowercase.
 * Utilise le service-role pour pouvoir écrire sur sessions malgré la RLS
 * qui n'autorise pas l'UPDATE côté client anonyme.
 */
export async function updateSessionEmailAction(
  sessionId: string,
  email: string,
): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any

  const clean = (email ?? '').trim().toLowerCase()
  // Validation simple, alignée sur le front
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(clean)) {
    return { error: 'Email invalide' }
  }

  const { error } = await admin
    .from('sessions')
    .update({ guest_email: clean })
    .eq('id', sessionId)

  if (error) return { error: error.message }
  return { success: true }
}

/**
 * Libération manuelle d'une table par le manager.
 * - Ferme les sessions actives de la table
 * - Écrase les commandes impayées comme "write-off" (payment_status='paid', payment_method=null)
 *   → disparaissent du dashboard actif, apparaissent en historique sans méthode
 * - Met la table en 'libre'
 * Retourne le montant impayé pour l'alerte côté client.
 */
export async function freeTableManuallyAction(
  tableId: string
): Promise<{ success?: boolean; error?: string; unpaidAmount?: number }> {
  const admin = createAdminClient() as any

  // 1. Toutes les commandes non finalisées de la table (payment_status='pending').
  //    Certaines sont en réalité PAYÉES (tous items is_paid=true, paiement carte
  //    avant livraison) — il faut juste finaliser le payment_status.
  //    D'autres sont VRAIMENT impayées (au moins un item is_paid=false) —
  //    elles seront enregistrées comme write-off (perte).
  const { data: pendingOrders } = await admin
    .from('orders')
    .select('id, total_amount, payment_method, order_items(is_paid)')
    .eq('table_id', tableId)
    .eq('payment_status', 'pending')

  const allPending = (pendingOrders ?? []) as any[]

  // "Déjà payée" : tous les items ont is_paid=true (paiement déjà encaissé
  // avant livraison) → on finalise simplement payment_status='paid'.
  const alreadyPaid = allPending.filter(
    (o) =>
      (o.order_items ?? []).length > 0
      && (o.order_items ?? []).every((i: any) => i.is_paid === true)
  )
  // "Vraiment impayée" : au moins un item is_paid=false → write-off.
  const trulyUnpaid = allPending.filter((o) => !alreadyPaid.includes(o))

  const unpaidAmount = trulyUnpaid.reduce(
    (s: number, o: any) => s + (o.total_amount ?? 0),
    0,
  )

  // 2a. Commandes déjà réglées : juste finaliser payment_status (garder la
  //     méthode de paiement d'origine pour les stats).
  const alreadyPaidIds = alreadyPaid.map((o) => o.id)
  if (alreadyPaidIds.length > 0) {
    await admin
      .from('orders')
      .update({
        payment_status: 'paid',
        updated_at: new Date().toISOString(),
      })
      .in('id', alreadyPaidIds)
  }

  // 2b. Commandes vraiment impayées : write-off (payment_method=null =
  //     perte identifiable dans la comptabilité).
  const trulyUnpaidIds = trulyUnpaid.map((o) => o.id)
  if (trulyUnpaidIds.length > 0) {
    await admin
      .from('order_items')
      .update({ is_paid: true })
      .in('order_id', trulyUnpaidIds)

    await admin
      .from('orders')
      .update({
        payment_status: 'paid',
        payment_method: null,
        updated_at: new Date().toISOString(),
      })
      .in('id', trulyUnpaidIds)
  }

  // 3. Fermer toutes les sessions actives de la table
  await admin
    .from('sessions')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('table_id', tableId)
    .eq('status', 'active')

  // 3.b Nettoyer les server_calls pending (appels serveur + demandes de paiement
  //     cash) de cette table — sans ça, une libération manuelle laisse des
  //     alertes fantômes coincées dans la Vue Serveur.
  await admin
    .from('server_calls')
    .update({ status: 'handled', handled_at: new Date().toISOString() })
    .eq('table_id', tableId)
    .eq('status', 'pending')

  // 4. Libérer la table
  const { error: tErr } = await admin
    .from('tables')
    .update({ status: 'libre' })
    .eq('id', tableId)

  if (tErr) return { error: tErr.message }

  return { success: true, unpaidAmount }
}
