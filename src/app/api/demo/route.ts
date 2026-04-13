import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, restaurant, city, phone, email, pack } = body

    if (!name || !restaurant || !city || !phone || !email) {
      return NextResponse.json({ error: 'Champs manquants' }, { status: 400 })
    }

    // Stocker la demande de démo dans Supabase
    const supabase = createAdminClient()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('demo_requests')
      .insert({
        name,
        restaurant_name: restaurant,
        city,
        phone,
        email,
        pack_interest: pack || null,
        status: 'pending',
      })

    if (error) {
      console.error('Supabase error:', error)
      return NextResponse.json({ error: 'Erreur base de données' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Demo request error:', err)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
