'use server'

import { createAdminClient } from '@/lib/supabase/server'

export async function createOrderAction(params: {
  restaurantId: string
  sessionId: string
  tableId: string
  items: { dishId: string; dishName: string; dishPrice: number; quantity: number; note?: string }[]
}): Promise<{ id: string; total_amount: number }> {
  const admin = createAdminClient() as any
  const subtotal = params.items.reduce((s, i) => s + i.dishPrice * i.quantity, 0)

  const { data: order, error: orderErr } = await admin
    .from('orders')
    .insert({
      restaurant_id: params.restaurantId,
      session_id: params.sessionId,
      table_id: params.tableId,
      status: 'pending',
      payment_status: 'pending',
      subtotal,
      total_amount: subtotal,
    })
    .select()
    .single()

  if (orderErr) {
    console.error('[createOrderAction] orders insert error:', orderErr.message)
    throw new Error(orderErr.message)
  }

  const lines = params.items.map((i) => ({
    order_id: order.id,
    dish_id: i.dishId,
    dish_name: i.dishName,
    dish_price: i.dishPrice,
    quantity: i.quantity,
    note: i.note ?? null,
    is_paid: false,
  }))

  const { error: itemsErr } = await admin.from('order_items').insert(lines)
  if (itemsErr) {
    console.error('[createOrderAction] order_items insert error:', itemsErr.message)
    throw new Error(itemsErr.message)
  }

  // Mise à jour du statut de la table (non bloquant)
  try {
    await admin.from('tables').update({ status: 'commande_en_cours' }).eq('id', params.tableId)
  } catch (e) {
    console.warn('[createOrderAction] updateTableStatus failed (non-fatal):', e)
  }

  return { id: order.id, total_amount: subtotal }
}

export async function createServerCallAction(params: {
  restaurantId: string
  sessionId: string
  tableId: string
  reason: 'call' | 'payment_cash'
  guestName?: string
}): Promise<void> {
  const admin = createAdminClient() as any

  const insertData: Record<string, unknown> = {
    restaurant_id: params.restaurantId,
    session_id: params.sessionId,
    table_id: params.tableId,
    reason: params.reason,
    status: 'pending',
  }

  // guest_name est optionnel — on l'inclut seulement si la colonne existe
  if (params.guestName) {
    insertData.guest_name = params.guestName
  }

  const { error } = await admin.from('server_calls').insert(insertData)

  if (error) {
    // Si la colonne guest_name n'existe pas encore dans le vrai DB, retry sans
    if (error.message?.includes('guest_name')) {
      delete insertData.guest_name
      const { error: error2 } = await admin.from('server_calls').insert(insertData)
      if (error2) {
        console.error('[createServerCallAction] retry error:', error2.message)
        throw new Error(error2.message)
      }
    } else {
      console.error('[createServerCallAction] error:', error.message)
      throw new Error(error.message)
    }
  }

  if (params.reason === 'payment_cash') {
    await admin.from('tables').update({ status: 'cash_a_encaisser' }).eq('id', params.tableId)
  }
}
