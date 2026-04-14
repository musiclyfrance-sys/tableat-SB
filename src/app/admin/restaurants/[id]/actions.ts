'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

// ── Trouve l'auth user par email ─────────────────────────────────────────────
async function findAuthUser(admin: any, email: string) {
  const { data: { users } } = await admin.auth.admin.listUsers({ perPage: 1000 })
  return (users ?? []).find((u: any) => u.email === email) ?? null
}

// ── Trouve l'auth user par restaurant_id dans les metadata ───────────────────
async function findAuthUserByRestaurant(admin: any, restaurantId: string) {
  const { data: { users } } = await admin.auth.admin.listUsers({ perPage: 1000 })
  const all = users ?? []
  return all.find((u: any) =>
    u.app_metadata?.restaurant_id   === restaurantId ||
    u.user_metadata?.restaurant_id  === restaurantId ||
    u.raw_app_meta_data?.restaurant_id  === restaurantId ||
    u.raw_user_meta_data?.restaurant_id === restaurantId
  ) ?? null
}

// ── Ban/unban selon statut ────────────────────────────────────────────────────
async function syncAuthBan(admin: any, restaurantId: string, status: string) {
  const authUser = await findAuthUserByRestaurant(admin, restaurantId)
  if (!authUser) return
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

  // Trouve l'auth user par restaurant_id (plus fiable que par email)
  let authUser = await findAuthUserByRestaurant(admin, restaurantId)

  // Fallback : cherche par email dans la table users
  if (!authUser && newEmail) {
    const { data: userRow } = await admin
      .from('users')
      .select('email')
      .eq('restaurant_id', restaurantId)
      .maybeSingle()
    if (userRow?.email) authUser = await findAuthUser(admin, userRow.email)
  }

  if (!authUser) return { error: 'Compte manager introuvable.' }

  // Met à jour dans Supabase Auth
  const authUpdates: Record<string, any> = {}
  if (newEmail && newEmail !== authUser.email) authUpdates.email = newEmail
  if (newPassword && newPassword.length >= 6)  authUpdates.password = newPassword

  // Stocke aussi dans app_metadata (trace permanente visible par l'admin)
  authUpdates.app_metadata = {
    restaurant_id:  restaurantId,
    password_plain: newPassword && newPassword.length >= 6 ? newPassword : (authUser.app_metadata?.password_plain ?? ''),
  }
  authUpdates.user_metadata = {
    restaurant_id:  restaurantId,
    password_plain: newPassword && newPassword.length >= 6 ? newPassword : (authUser.user_metadata?.password_plain ?? ''),
  }

  const { error: authErr } = await admin.auth.admin.updateUserById(authUser.id, authUpdates)
  if (authErr) return { error: authErr.message }

  // Met aussi à jour la table users (plusieurs tentatives)
  const email = newEmail || authUser.email
  const pwd   = newPassword && newPassword.length >= 6 ? newPassword : null

  await admin.from('users').upsert(
    { id: authUser.id, email, role: 'manager', restaurant_id: restaurantId, ...(pwd ? { password_plain: pwd } : {}) },
    { onConflict: 'email' }
  ).catch(() =>
    admin.from('users').upsert(
      { email, role: 'manager', restaurant_id: restaurantId, ...(pwd ? { password_plain: pwd } : {}) },
      { onConflict: 'email' }
    )
  )

  revalidatePath(`/admin/restaurants/${restaurantId}`)
  return { success: true }
}

// ── 3. Supprimer restaurant ───────────────────────────────────────────────────
export async function deleteRestaurantAction(id: string) {
  const admin = createAdminClient() as any

  const authUser = await findAuthUserByRestaurant(admin, id)
  if (authUser) await admin.auth.admin.deleteUser(authUser.id)

  const { error } = await admin.from('restaurants').delete().eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/admin')
  return { success: true }
}
