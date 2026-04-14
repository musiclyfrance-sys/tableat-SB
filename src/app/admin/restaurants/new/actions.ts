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

  // 1. Crée l'utilisateur Auth
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  if (authError) return { error: authError.message }

  // 2. Crée le restaurant
  const { data: restaurant, error: dbError } = await admin
    .from('restaurants')
    .insert({ name, slug, pack: pack ?? 1, status: status ?? 'trial' })
    .select()
    .single()

  if (dbError) {
    await admin.auth.admin.deleteUser(authData.user.id)
    return { error: dbError.message }
  }

  // 3. Stocke restaurant_id dans user_metadata ET app_metadata (double sécurité)
  await admin.auth.admin.updateUserById(authData.user.id, {
    user_metadata: { restaurant_id: restaurant.id },
    app_metadata:  { restaurant_id: restaurant.id },
  })

  // 4. Lie dans la table users via UPSERT (pas d'erreur si email existe déjà)
  // Essai 1 : avec tous les champs
  const { error: e1 } = await admin.from('users').upsert({
    id:             authData.user.id,
    email:          email,
    role:           'manager',
    restaurant_id:  restaurant.id,
    password_plain: password,
    name:           name,
  }, { onConflict: 'email' })

  // Essai 2 : sans id ni name (si la table n'a pas ces colonnes)
  if (e1) {
    await admin.from('users').upsert({
      email:          email,
      role:           'manager',
      restaurant_id:  restaurant.id,
      password_plain: password,
    }, { onConflict: 'email' })
  }

  return { success: true, slug: restaurant.slug }
}
