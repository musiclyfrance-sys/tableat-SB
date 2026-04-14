'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getMyRestaurantAction } from '@/app/(dashboard)/getMyRestaurant'
import { randomUUID } from 'crypto'

// On réutilise exactement la même logique que le sidebar pour trouver le restaurant
async function getRestaurantId(): Promise<string | null> {
  const restaurant = await getMyRestaurantAction()
  return restaurant?.id ?? null
}

export async function createTableAction(name: string) {
  const admin        = createAdminClient() as any
  const restaurantId = await getRestaurantId()

  if (!restaurantId) {
    return { error: 'Restaurant introuvable. Reconnectez-vous ou contactez l\'administrateur.' }
  }

  const { data, error } = await admin
    .from('tables')
    .insert({
      restaurant_id: restaurantId,
      internal_name: name.trim(),
      qr_token:      randomUUID(),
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
