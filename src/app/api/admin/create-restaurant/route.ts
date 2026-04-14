// ============================================================
// POST /api/admin/create-restaurant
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
      email_confirm: true, // confirme directement, pas besoin de vérification email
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
      // Rollback : supprime l'utilisateur Auth créé
      await admin.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json({ error: dbError.message }, { status: 400 })
    }

    // 3. Crée l'entrée dans la table users (lie auth_uid → restaurant)
    const { error: userError } = await admin
      .from('users')
      .insert({
        restaurant_id: restaurant.id,
        role:  'manager',
        name:  name,
        email: email,
      })

    if (userError) {
      // Pas critique — le restaurant existe, l'auth aussi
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
