'use server'

import { createAdminClient } from '@/lib/supabase/server'

export async function createRestaurantAction(form: {
  name: string
  slug: string
  email: string
  password: string
  pack: number
  status: string
}) {
  const { name, slug, email, password, pack, status } = form

  if (!name || !slug || !email || !password) {
    return { error: 'Champs manquants.' }
  }

  const admin = createAdminClient() as any

  // 1. Crée l'utilisateur Supabase Auth
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (authError) {
    return { error: authError.message }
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
    return { error: dbError.message }
  }

  // 3. Lie auth_uid → restaurant dans la table users (+ mot de passe en clair pour l'admin)
  await admin.from('users').insert({
    restaurant_id: restaurant.id,
    role:           'manager',
    name:           name,
    email:          email,
    password_plain: password,
  })

  return { success: true, slug: restaurant.slug }
}
