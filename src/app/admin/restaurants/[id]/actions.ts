'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateRestaurantAction(id: string, fields: {
  name?: string
  slug?: string
  pack?: number
  status?: string
}) {
  const admin = createAdminClient() as any
  const { error } = await admin
    .from('restaurants')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/admin')
  revalidatePath(`/admin/restaurants/${id}`)
  return { success: true }
}

export async function updateManagerEmailAction(restaurantId: string, newEmail: string) {
  const admin = createAdminClient() as any

  // Trouve l'user en DB
  const { data: userRow } = await admin
    .from('users')
    .select('email')
    .eq('restaurant_id', restaurantId)
    .eq('role', 'manager')
    .single()

  if (!userRow) return { error: 'Manager introuvable.' }

  // Trouve l'user dans Auth par email actuel
  const { data: { users }, error: listErr } = await admin.auth.admin.listUsers()
  if (listErr) return { error: listErr.message }

  const authUser = users.find((u: any) => u.email === userRow.email)
  if (!authUser) return { error: 'Compte Auth introuvable.' }

  // Met à jour l'email dans Auth
  const { error: authErr } = await admin.auth.admin.updateUserById(authUser.id, { email: newEmail })
  if (authErr) return { error: authErr.message }

  // Met à jour l'email dans la table users
  const { error: dbErr } = await admin
    .from('users')
    .update({ email: newEmail })
    .eq('restaurant_id', restaurantId)
    .eq('role', 'manager')

  if (dbErr) return { error: dbErr.message }

  revalidatePath(`/admin/restaurants/${restaurantId}`)
  return { success: true }
}

export async function resetPasswordAction(restaurantId: string, newPassword: string) {
  if (newPassword.length < 8) return { error: 'Minimum 8 caractères.' }

  const admin = createAdminClient() as any

  // Trouve l'email du manager
  const { data: userRow } = await admin
    .from('users')
    .select('email')
    .eq('restaurant_id', restaurantId)
    .eq('role', 'manager')
    .single()

  if (!userRow) return { error: 'Manager introuvable.' }

  // Trouve dans Auth
  const { data: { users }, error: listErr } = await admin.auth.admin.listUsers()
  if (listErr) return { error: listErr.message }

  const authUser = users.find((u: any) => u.email === userRow.email)
  if (!authUser) return { error: 'Compte Auth introuvable.' }

  // Reset le mot de passe
  const { error: authErr } = await admin.auth.admin.updateUserById(authUser.id, {
    password: newPassword,
  })

  if (authErr) return { error: authErr.message }
  return { success: true }
}

export async function deleteRestaurantAction(id: string) {
  const admin = createAdminClient() as any

  // Trouve le manager pour supprimer son compte Auth aussi
  const { data: userRow } = await admin
    .from('users')
    .select('email')
    .eq('restaurant_id', id)
    .eq('role', 'manager')
    .single()

  if (userRow) {
    const { data: { users } } = await admin.auth.admin.listUsers()
    const authUser = users?.find((u: any) => u.email === userRow.email)
    if (authUser) {
      await admin.auth.admin.deleteUser(authUser.id)
    }
  }

  // Supprime le restaurant (cascade supprime tables, catégories, plats, etc.)
  const { error } = await admin.from('restaurants').delete().eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/admin')
  return { success: true }
}
