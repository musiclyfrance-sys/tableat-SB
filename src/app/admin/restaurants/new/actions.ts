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

  // 3. Stocke TOUT dans les metadata Auth (source de vérité principale — ne rate jamais)
  await admin.auth.admin.updateUserById(authData.user.id, {
    user_metadata: { restaurant_id: restaurant.id, password_plain: password },
    app_metadata:  { restaurant_id: restaurant.id, password_plain: password },
  })

  // 4. Essaie d'insérer dans la table users (plusieurs tentatives du plus complet au plus simple)
  const baseRow = { email, role: 'manager', restaurant_id: restaurant.id }

  // Tentative 1 : tout inclus
  const { error: e1 } = await admin.from('users').upsert(
    { id: authData.user.id, ...baseRow, password_plain: password, name },
    { onConflict: 'email' }
  )
  if (e1) {
    // Tentative 2 : sans id (au cas où FK sur auth.users pose problème)
    const { error: e2 } = await admin.from('users').upsert(
      { ...baseRow, password_plain: password },
      { onConflict: 'email' }
    )
    if (e2) {
      // Tentative 3 : colonnes minimales garanties
      await admin.from('users').upsert(baseRow, { onConflict: 'email' })
    }
  }

  return { success: true, slug: restaurant.slug }
}
