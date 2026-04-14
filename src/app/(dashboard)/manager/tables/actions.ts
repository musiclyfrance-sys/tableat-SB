'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

async function getRestaurantId(): Promise<string | null> {
  const supabase = await createClient()
  const admin = createAdminClient() as any

  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return null

  // Méthode 1 : table users
  const { data: userRow } = await admin
    .from('users')
    .select('restaurant_id')
    .eq('email', user.email)
    .eq('role', 'manager')
    .maybeSingle()

  if (userRow?.restaurant_id) return userRow.restaurant_id

  // Méthode 2 : user_metadata de l'auth
  const metaId = user.user_metadata?.restaurant_id
  if (metaId) return metaId

  return null
}

export async function createTableAction(name: string) {
  const admin = createAdminClient() as any
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé.' }

  const { data, error } = await admin
    .from('tables')
    .insert({
      restaurant_id: restaurantId,
      internal_name: name.trim(),
      status: 'libre',
      is_active: true,
    })
    .select('id, internal_name, qr_token, status, is_active')
    .single()

  if (error) return { error: error.message }
  revalidatePath('/manager/tables')
  return { success: true, table: data }
}

export async function renameTableAction(id: string, name: string) {
  const admin = createAdminClient() as any
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé.' }

  const { error } = await admin
    .from('tables')
    .update({ internal_name: name.trim() })
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) return { error: error.message }
  revalidatePath('/manager/tables')
  return { success: true }
}

export async function deleteTableAction(id: string) {
  const admin = createAdminClient() as any
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé.' }

  const { error } = await admin
    .from('tables')
    .delete()
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) return { error: error.message }
  revalidatePath('/manager/tables')
  return { success: true }
}
