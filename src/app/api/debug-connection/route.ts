import { NextResponse } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

export async function GET() {
  const results: Record<string, unknown> = {}

  const URL  = process.env.NEXT_PUBLIC_SUPABASE_URL  ?? ''
  const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
  const SRK  = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''

  // 1. Env vars
  results.env = {
    hasUrl:      !!URL,
    url:         URL.slice(0, 40),
    hasAnonKey:  !!ANON,
    hasServiceKey: !!SRK,
    serviceKeyLen: SRK.length,
  }

  // 2. Admin client — lecture restaurant
  try {
    const admin = createSupabaseClient(URL, SRK, { auth: { autoRefreshToken: false, persistSession: false } }) as any
    const { data: rests, error: rErr } = await admin.from('restaurants').select('id, name, slug').limit(1)
    results.adminRestaurant = { ok: !rErr, name: rests?.[0]?.name, id: rests?.[0]?.id, error: rErr?.message }

    if (rests?.[0]) {
      const restaurantId = rests[0].id
      const { data: tbls, error: tErr } = await admin.from('tables').select('id, internal_name, restaurant_id').eq('restaurant_id', restaurantId).limit(1)
      results.adminTable = { ok: !tErr, table: tbls?.[0], error: tErr?.message }

      // 3. Test INSERT session avec admin
      if (tbls?.[0]) {
        const tableId = tbls[0].id
        const { data: sess, error: sErr } = await admin.from('sessions').insert({
          restaurant_id: restaurantId,
          table_id: tableId,
          guest_name: 'DEBUG_TEST',
          guest_email: 'debug@test.com',
          language: 'fr',
          status: 'active',
        }).select().single()
        results.adminInsertSession = { ok: !sErr, id: sess?.id, error: sErr?.message }

        // 4. Test INSERT order avec admin
        if (sess) {
          const { data: ord, error: oErr } = await admin.from('orders').insert({
            restaurant_id: restaurantId,
            session_id: sess.id,
            table_id: tableId,
            status: 'pending',
            payment_status: 'pending',
            subtotal: 99,
            total_amount: 99,
          }).select().single()
          results.adminInsertOrder = { ok: !oErr, id: ord?.id, error: oErr?.message }

          // 5. Test INSERT server_call avec admin
          const { data: call, error: cErr } = await admin.from('server_calls').insert({
            restaurant_id: restaurantId,
            session_id: sess.id,
            table_id: tableId,
            reason: 'call',
            status: 'pending',
          }).select().single()
          results.adminInsertServerCall = { ok: !cErr, id: call?.id, error: cErr?.message }

          // 6. Test INSERT identique avec client ANON (simule le guest)
          const anon = createSupabaseClient(URL, ANON) as any
          const { data: anonOrd, error: anonErr } = await anon.from('orders').insert({
            restaurant_id: restaurantId,
            session_id: sess.id,
            table_id: tableId,
            status: 'pending',
            payment_status: 'pending',
            subtotal: 99,
            total_amount: 99,
          }).select().single()
          results.anonInsertOrder = { ok: !anonErr, id: anonOrd?.id, error: anonErr?.message }

          const { data: anonCall, error: anonCallErr } = await anon.from('server_calls').insert({
            restaurant_id: restaurantId,
            session_id: sess.id,
            table_id: tableId,
            reason: 'call',
            status: 'pending',
          }).select().single()
          results.anonInsertServerCall = { ok: !anonCallErr, id: anonCall?.id, error: anonCallErr?.message }

          // Cleanup — supprime tout ce qui a été créé
          if (anonOrd)  await admin.from('orders').delete().eq('id', anonOrd.id)
          if (ord)      await admin.from('orders').delete().eq('id', ord.id)
          if (anonCall) await admin.from('server_calls').delete().eq('id', anonCall.id)
          if (call)     await admin.from('server_calls').delete().eq('id', call.id)
          await admin.from('sessions').delete().eq('id', sess.id)
        }
      }
    }
  } catch (e: any) {
    results.fatalError = e.message
  }

  return NextResponse.json(results, { headers: { 'Cache-Control': 'no-store' } })
}
