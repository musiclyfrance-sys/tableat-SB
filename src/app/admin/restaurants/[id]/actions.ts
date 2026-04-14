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
  try {
    const { data: userRow } = await admin
      .from('users').select('id').eq('restaurant_id', restaurantId).maybeSingle()
    if (!userRow?.id) return
    const banDuration = status === 'inactive' ? '876000h' : 'none'
    await admin.auth.admin.updateUserById(userRow.id, { ban_duration: banDuration })
  } catch {}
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

  try {
    // Méthode 1 : récupère l'ID auth depuis la table users (direct, rapide)
    const { data: userRow } = await admin
      .from('users')
      .select('id, email')
      .eq('restaurant_id', restaurantId)
      .maybeSingle()

    let authUserId: string | null = userRow?.id ?? null
    let currentEmail: string      = userRow?.email ?? newEmail

    // Méthode 2 : si pas d'ID en DB, cherche dans Auth par email
    if (!authUserId && currentEmail) {
      const { data: authByEmail } = await admin.auth.admin.listUsers({ perPage: 50 })
      const match = (authByEmail?.users ?? []).find((u: any) => u.email === currentEmail)
      authUserId = match?.id ?? null
    }

    if (!authUserId) return { error: 'Compte manager introuvable. Vérifiez que le restaurant a bien été créé.' }

    // Récupère les données fraîches pour garder les metadata existantes
    const { data: freshData } = await admin.auth.admin.getUserById(authUserId)
    const freshUser = freshData?.user
    if (!freshUser) return { error: 'Impossible de récupérer le compte Auth.' }

    const pwd = newPassword && newPassword.length >= 6 ? newPassword : null

    // Met à jour dans Supabase Auth
    const authUpdates: Record<string, any> = {
      app_metadata: {
        restaurant_id:  restaurantId,
        password_plain: pwd ?? (freshUser.app_metadata?.password_plain ?? freshUser.raw_app_meta_data?.password_plain ?? ''),
      },
      user_metadata: {
        restaurant_id:  restaurantId,
        password_plain: pwd ?? (freshUser.user_metadata?.password_plain ?? freshUser.raw_user_meta_data?.password_plain ?? ''),
      },
    }
    if (newEmail && newEmail !== freshUser.email) authUpdates.email    = newEmail
    if (pwd)                                       authUpdates.password = pwd

    const { error: authErr } = await admin.auth.admin.updateUserById(authUserId, authUpdates)
    if (authErr) return { error: authErr.message }

    // Met à jour la table users
    const finalEmail = newEmail || currentEmail
    const upsertRow: Record<string, any> = {
      id: authUserId, email: finalEmail, role: 'manager', restaurant_id: restaurantId,
    }
    if (pwd) upsertRow.password_plain = pwd

    const { error: e1 } = await admin.from('users').upsert(upsertRow, { onConflict: 'email' })
    if (e1) {
      // Sans id (contrainte FK éventuelle)
      const { id: _id, ...rowWithoutId } = upsertRow
      await admin.from('users').upsert(rowWithoutId, { onConflict: 'email' })
    }

    revalidatePath(`/admin/restaurants/${restaurantId}`)
    return { success: true }

  } catch (err: any) {
    return { error: err?.message ?? 'Erreur inconnue.' }
  }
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
