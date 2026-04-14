'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { getMyRestaurantAction } from '@/app/(dashboard)/getMyRestaurant'

// Appelé quand le manager change son mot de passe depuis ses paramètres
// → met à jour Auth + password_plain dans users (visible super-admin)
export async function updateManagerPasswordAction(newPassword: string) {
  if (newPassword.length < 8) return { error: 'Minimum 8 caractères.' }

  const supabase = await createClient()
  const admin    = createAdminClient() as any

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non connecté.' }

  // 1. Met à jour dans Supabase Auth
  const { error: authErr } = await supabase.auth.updateUser({ password: newPassword })
  if (authErr) return { error: authErr.message }

  // 2. Sync password_plain → visible dans l'admin Tableat
  await admin
    .from('users')
    .update({ password_plain: newPassword })
    .eq('email', user.email)
    .eq('role', 'manager')

  revalidatePath('/manager/settings')
  return { success: true }
}

// Appelé quand le manager change son email
export async function updateManagerEmailAction(newEmail: string) {
  if (!newEmail) return { error: 'Email invalide.' }

  const supabase = await createClient()
  const admin    = createAdminClient() as any

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non connecté.' }

  // 1. Met à jour dans Supabase Auth
  const { error: authErr } = await supabase.auth.updateUser({ email: newEmail })
  if (authErr) return { error: authErr.message }

  // 2. Sync email → visible dans l'admin Tableat
  await admin
    .from('users')
    .update({ email: newEmail })
    .eq('email', user.email)
    .eq('role', 'manager')

  revalidatePath('/manager/settings')
  return { success: true }
}

// Appelé quand le manager sauvegarde le profil restaurant
export async function updateRestaurantProfileAction(data: {
  name?: string
  description?: string
  phone?: string
  instagram?: string
  facebook?: string
  gmbUrl?: string
}) {
  const supabase = await createClient()
  const admin    = createAdminClient() as any
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non connecté.' }

  const restaurant = await getMyRestaurantAction()
  if (!restaurant?.id) return { error: 'Restaurant introuvable.' }

  // Prépare les champs à mettre à jour (seulement ceux qui existent en DB)
  const updates: Record<string, any> = {}
  if (data.name !== undefined) updates.name = data.name
  if (data.description !== undefined) updates.description_fr = data.description
  if (data.phone !== undefined) updates.phone = data.phone
  if (data.instagram !== undefined) updates.social_instagram = data.instagram
  if (data.facebook !== undefined) updates.social_facebook = data.facebook
  if (data.gmbUrl !== undefined) updates.google_my_business_url = data.gmbUrl

  if (Object.keys(updates).length > 0) {
    const { error } = await admin
      .from('restaurants')
      .update(updates)
      .eq('id', restaurant.id)
    if (error) {
      // Si certaines colonnes n'existent pas, essaie avec juste le nom
      if (updates.name) {
        await admin.from('restaurants').update({ name: updates.name }).eq('id', restaurant.id)
      }
    }
  }

  revalidatePath('/manager/settings')
  revalidatePath('/manager')
  return { success: true }
}
