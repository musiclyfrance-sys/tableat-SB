'use server'

import { createAdminClient } from '@/lib/supabase/server'

export async function getPendingServerCallsAction(restaurantId: string) {
  const admin = createAdminClient() as any
  const { data } = await admin
    .from('server_calls')
    .select('id, table_id, reason, guest_name, status, created_at, tables(internal_name)')
    .eq('restaurant_id', restaurantId)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
  return (data ?? []).map((sc: any) => ({
    id: sc.id,
    table_id: sc.table_id,
    table_name: sc.tables?.internal_name ?? '—',
    reason: sc.reason as 'call' | 'payment_cash',
    guest_name: sc.guest_name ?? null,
    status: sc.status as 'pending' | 'handled',
    created_at: sc.created_at,
  }))
}

export async function markServerCallHandledAction(callId: string) {
  const admin = createAdminClient() as any
  await admin
    .from('server_calls')
    .update({ status: 'handled', handled_at: new Date().toISOString() })
    .eq('id', callId)
}
