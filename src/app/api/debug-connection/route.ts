import { NextResponse } from 'next/server'

export async function GET() {
  const results: Record<string, unknown> = {}

  // 1. Variables d'environnement
  results.env = {
    hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseUrl: (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').slice(0, 40),
    hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    hasServiceRoleKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    serviceRoleKeyPrefix: (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').slice(0, 20),
  }

  // 2. Test client admin (service_role)
  try {
    const { createAdminClient } = await import('@/lib/supabase/server')
    const admin = createAdminClient() as any

    const { data: restaurants, error: rErr } = await admin
      .from('restaurants')
      .select('id, name')
      .limit(1)

    results.adminClient = {
      success: !rErr,
      restaurant: restaurants?.[0]?.name ?? null,
      error: rErr?.message ?? null,
    }

    // 3. Test lecture sessions
    const { data: sessions, error: sErr } = await admin
      .from('sessions')
      .select('id, status')
      .limit(3)

    results.sessions = {
      success: !sErr,
      count: sessions?.length ?? 0,
      error: sErr?.message ?? null,
    }

    // 4. Test lecture server_calls
    const { data: calls, error: cErr } = await admin
      .from('server_calls')
      .select('id, reason, status')
      .limit(3)

    results.serverCalls = {
      success: !cErr,
      count: calls?.length ?? 0,
      error: cErr?.message ?? null,
    }

    // 5. Test lecture orders
    const { data: orders, error: oErr } = await admin
      .from('orders')
      .select('id, status')
      .limit(3)

    results.orders = {
      success: !oErr,
      count: orders?.length ?? 0,
      error: oErr?.message ?? null,
    }

    // 6. Test si tables ont la colonne status correcte
    const { data: tables, error: tErr } = await admin
      .from('tables')
      .select('id, internal_name, status')
      .limit(3)

    results.tables = {
      success: !tErr,
      sample: tables?.[0] ?? null,
      error: tErr?.message ?? null,
    }

  } catch (e: any) {
    results.adminClient = { success: false, error: e.message }
  }

  return NextResponse.json(results, {
    headers: { 'Cache-Control': 'no-store' },
  })
}
