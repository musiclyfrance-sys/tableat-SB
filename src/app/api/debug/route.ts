import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const sb = await createClient()

    const { data: tables, error: tErr } = await sb.from('tables').select('*')
    const { data: restaurants, error: rErr } = await sb.from('restaurants').select('id, name, slug')
    const { data: categories, error: cErr } = await sb.from('categories').select('id, name_fr')

    return NextResponse.json({
      tables: { data: tables, error: tErr?.message },
      restaurants: { data: restaurants, error: rErr?.message },
      categories: { data: categories, error: cErr?.message },
      env: {
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.slice(0, 30) + '...',
        hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      }
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
