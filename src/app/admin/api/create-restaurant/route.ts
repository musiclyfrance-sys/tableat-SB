// ============================================================
// POST /admin/api/create-restaurant  (accessible via admin.tableat.ma)
// Crée un compte Supabase Auth + un restaurant en DB
// Utilise le client admin (service_role) — bypasse le RLS
// ============================================================
import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const { name, slug, email, password, pack, status } = await request.json()

    if (!name || !slug || !email || !password) {
      return NextResponse.json({ error: 'Champs manquants.' }, { status: 400 })
    }

    const admin = createAdminClient() as any

    // 1. Crée l'utilisateur Supabase Auth
    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 })
    }

    // 2. Crée le restaurant en DB
    const { data: restaurant, error: dbError } = await admin
      .from('restaurants')
      .insert({ name, slug, pack: pack ?? 1, status: status ?? 'trial' })
      .select()
      .single()

    if (dbError) {
      await admin.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json({ error: dbError.message }, { status: 400 })
    }

    // 3. Lie auth_uid → restaurant dans la table users
    const { error: userError } = await admin
      .from('users')
      .insert({
        restaurant_id: restaurant.id,
        role:  'manager',
        name:  name,
        email: email,
      })

    if (userError) {
      console.error('users insert error:', userError.message)
    }

    return NextResponse.json({
      success: true,
      restaurantId: restaurant.id,
      slug: restaurant.slug,
    })
  } catch (err) {
    console.error('create-restaurant error:', err)
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 })
  }
}
