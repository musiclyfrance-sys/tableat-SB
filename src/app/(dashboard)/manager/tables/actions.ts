'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'
import { randomUUID } from 'crypto'

// Cherche le restaurant ID avec TOUS les fallbacks possibles
async function getRestaurantId(): Promise<string | null> {
  const supabase = await createClient()
  const admin    = createAdminClient() as any

  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return null

  // 1. Via la table users (méthode principale)
  const { data: byEmail } = await admin
    .from('users')
    .select('restaurant_id')
    .eq('email', user.email)
    .eq('role', 'manager')
    .maybeSingle()
  if (byEmail?.restaurant_id) return byEmail.restaurant_id

  // 2. Via l'ID auth dans la table users
  const { data: byId } = await admin
    .from('users')
    .select('restaurant_id')
    .eq('id', user.id)
    .maybeSingle()
  if (byId?.restaurant_id) return byId.restaurant_id

  // 3. Via user_metadata (session courante)
  if (user.user_metadata?.restaurant_id) return user.user_metadata.restaurant_id

  // 4. Via user_metadata dans Auth admin (vieux comptes)
  const { data: authList } = await admin.auth.admin.listUsers()
  const authUser = (authList?.users ?? []).find((u: any) => u.email === user.email)
  if (authUser?.user_metadata?.restaurant_id) return authUser.user_metadata.restaurant_id

  // 5. Dernier recours : s'il y a exactement 1 restaurant en base, c'est forcément le leur
  const { data: allRests } = await admin
    .from('restaurants')
    .select('id')
    .limit(2)
  if (allRests?.length === 1) {
    // Crée l'entrée manquante dans users pour les prochaines fois
    await admin.from('users').upsert({
      id:            user.id,
      email:         user.email,
      role:          'manager',
      restaurant_id: allRests[0].id,
    }, { onConflict: 'email' })
    return allRests[0].id
  }

  return null
}

export async function createTableAction(name: string) {
  const admin        = createAdminClient() as any
  const restaurantId = await getRestaurantId()

  if (!restaurantId) {
    return { error: 'Impossible de trouver votre restaurant. Rechargez la page ou contactez l\'administrateur.' }
  }

  const { data, error } = await admin
    .from('tables')
    .insert({
      restaurant_id: restaurantId,
      internal_name: name.trim(),
      qr_token:      randomUUID(),   // généré côté serveur si pas de défaut en DB
      status:        'libre',
      is_active:     true,
    })
    .select('id, internal_name, qr_token, status, is_active')
    .single()

  if (error) return { error: error.message }
  return { success: true, table: data }
}

export async function renameTableAction(id: string, name: string) {
  const admin        = createAdminClient() as any
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé.' }

  const { error } = await admin
    .from('tables')
    .update({ internal_name: name.trim() })
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) return { error: error.message }
  return { success: true }
}

export async function deleteTableAction(id: string) {
  const admin        = createAdminClient() as any
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé.' }

  const { error } = await admin
    .from('tables')
    .delete()
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) return { error: error.message }
  return { success: true }
}
