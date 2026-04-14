'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

// ── Helper : trouve l'auth user depuis l'email ────────────────────────────────
async function findAuthUser(admin: any, email: string) {
  const { data: { users }, error } = await admin.auth.admin.listUsers()
  if (error) return null
  return users.find((u: any) => u.email === email) ?? null
}

// ── Helper : ban/unban selon statut ──────────────────────────────────────────
async function syncAuthBan(admin: any, restaurantId: string, status: string) {
  const { data: userRow } = await admin
    .from('users')
    .select('email')
    .eq('restaurant_id', restaurantId)
    .eq('role', 'manager')
    .single()

  if (!userRow) return

  const authUser = await findAuthUser(admin, userRow.email)
  if (!authUser) return

  // inactive → bannir (plus d'accès), active/trial → débannir
  const banDuration = status === 'inactive' ? '876000h' : 'none'
  await admin.auth.admin.updateUserById(authUser.id, { ban_duration: banDuration })
}

// ── 1. Mettre à jour infos restaurant (nom, slug, pack, statut) ──────────────
export async function updateRestaurantAction(
  id: string,
  fields: { name?: string; slug?: string; pack?: number; status?: string }
) {
  const admin = createAdminClient() as any

  const { error } = await admin
    .from('restaurants')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return { error: error.message }

  // Si le statut a changé → ban/unban le compte manager
  if (fields.status !== undefined) {
    await syncAuthBan(admin, id, fields.status)
  }

  revalidatePath('/admin')
  revalidatePath(`/admin/restaurants/${id}`)
  return { success: true }
}

// ── 2. Mettre à jour email + mot de passe manager ────────────────────────────
export async function updateManagerCredentialsAction(
  restaurantId: string,
  newEmail: string,
  newPassword: string
) {
  const admin = createAdminClient() as any

  // Récupère l'email actuel depuis la DB
  const { data: userRow } = await admin
    .from('users')
    .select('email')
    .eq('restaurant_id', restaurantId)
    .eq('role', 'manager')
    .single()

  if (!userRow) return { error: 'Manager introuvable.' }

  const authUser = await findAuthUser(admin, userRow.email)
  if (!authUser) return { error: 'Compte Auth introuvable.' }

  // Prépare les champs à mettre à jour dans Auth
  const authUpdates: Record<string, string> = {}
  if (newEmail && newEmail !== userRow.email) authUpdates.email = newEmail
  if (newPassword && newPassword.length >= 8) authUpdates.password = newPassword

  if (Object.keys(authUpdates).length > 0) {
    const { error: authErr } = await admin.auth.admin.updateUserById(authUser.id, authUpdates)
    if (authErr) return { error: authErr.message }
  }

  // Met à jour la DB (email + mot de passe en clair)
  const dbUpdates: Record<string, string> = {}
  if (newEmail) dbUpdates.email = newEmail
  if (newPassword && newPassword.length >= 8) dbUpdates.password_plain = newPassword

  if (Object.keys(dbUpdates).length > 0) {
    await admin
      .from('users')
      .update(dbUpdates)
      .eq('restaurant_id', restaurantId)
      .eq('role', 'manager')
  }

  revalidatePath(`/admin/restaurants/${restaurantId}`)
  return { success: true }
}

// ── 3. Supprimer restaurant ───────────────────────────────────────────────────
export async function deleteRestaurantAction(id: string) {
  const admin = createAdminClient() as any

  const { data: userRow } = await admin
    .from('users')
    .select('email')
    .eq('restaurant_id', id)
    .eq('role', 'manager')
    .single()

  if (userRow) {
    const authUser = await findAuthUser(admin, userRow.email)
    if (authUser) await admin.auth.admin.deleteUser(authUser.id)
  }

  const { error } = await admin.from('restaurants').delete().eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/admin')
  return { success: true }
}
