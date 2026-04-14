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

  // Met aussi à jour le mot de passe dans les metadata (source de vérité pour l'admin)
  const metaUpdates: Record<string, string> = {}
  if (newEmail) metaUpdates.email = newEmail
  if (newPassword && newPassword.length >= 8) metaUpdates.password_plain = newPassword

  const fullAuthUpdates: Record<string, any> = { ...authUpdates }
  if (Object.keys(metaUpdates).length > 0) {
    fullAuthUpdates.app_metadata  = { restaurant_id: restaurantId, ...metaUpdates }
    fullAuthUpdates.user_metadata = { restaurant_id: restaurantId, ...metaUpdates }
  }

  if (Object.keys(fullAuthUpdates).length > 0) {
    const { error: authErr } = await admin.auth.admin.updateUserById(authUser.id, fullAuthUpdates)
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

// ── 4. Réparer le lien manager → restaurant (pour les vieux comptes) ──────────
export async function repairManagerLinkAction(restaurantId: string, managerEmail: string) {
  const admin = createAdminClient() as any

  // Trouve l'auth user par email
  const { data: { users } } = await admin.auth.admin.listUsers()
  const authUser = (users ?? []).find((u: any) => u.email === managerEmail)
  if (!authUser) return { error: `Aucun compte Auth trouvé pour ${managerEmail}` }

  // Met à jour user_metadata et app_metadata dans Auth
  await admin.auth.admin.updateUserById(authUser.id, {
    user_metadata: { restaurant_id: restaurantId },
    app_metadata:  { restaurant_id: restaurantId },
  })

  // Upsert dans la table users
  await admin.from('users').upsert({
    id:            authUser.id,
    email:         managerEmail,
    role:          'manager',
    restaurant_id: restaurantId,
  }, { onConflict: 'email' })

  // Deuxième essai sans id si le premier a échoué (contrainte FK)
  const { data: check } = await admin
    .from('users')
    .select('restaurant_id')
    .eq('email', managerEmail)
    .maybeSingle()

  if (!check) {
    await admin.from('users').upsert({
      email:         managerEmail,
      role:          'manager',
      restaurant_id: restaurantId,
    }, { onConflict: 'email' })
  }

  return { success: true }
}
