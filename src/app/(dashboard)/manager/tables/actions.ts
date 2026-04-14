'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

async function getRestaurantId() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await (supabase as any)
    .from('users')
    .select('restaurant_id')
    .eq('email', user.email!)
    .eq('role', 'manager')
    .maybeSingle()

  return (data as any)?.restaurant_id ?? null
}

export async function createTableAction(name: string) {
  const supabase = await createClient()
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé.' }

  const { data, error } = await (supabase as any)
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
  const supabase = await createClient()
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé.' }

  const { error } = await (supabase as any)
    .from('tables')
    .update({ internal_name: name.trim() })
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) return { error: error.message }
  revalidatePath('/manager/tables')
  return { success: true }
}

export async function deleteTableAction(id: string) {
  const supabase = await createClient()
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé.' }

  const { error } = await (supabase as any)
    .from('tables')
    .delete()
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) return { error: error.message }
  revalidatePath('/manager/tables')
  return { success: true }
}
