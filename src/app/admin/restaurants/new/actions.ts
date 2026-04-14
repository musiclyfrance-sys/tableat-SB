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
    await admin.auth.admin.deleteUser(authData.user.id)
    return { error: dbError.message }
  }

  // 3. Stocke restaurant_id dans user_metadata (fallback si users table échoue)
  await admin.auth.admin.updateUserById(authData.user.id, {
    user_metadata: { restaurant_id: restaurant.id },
  })

  // 4. Lie auth_uid → restaurant dans la table users
  const { error: usersError } = await admin.from('users').insert({
    id:             authData.user.id,
    restaurant_id:  restaurant.id,
    role:           'manager',
    name:           name,
    email:          email,
    password_plain: password,
  })

  if (usersError) {
    // Non-fatal : le fallback user_metadata suffira
    console.error('users insert error:', usersError.message)
  }

  return { success: true, slug: restaurant.slug }
}
