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
  linkedin?: string
  logoUrl?: string
  bgType?: string
  bgValue?: string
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
  if (data.linkedin !== undefined) updates.social_linkedin = data.linkedin
  if (data.logoUrl !== undefined) updates.logo_url = data.logoUrl
  if (data.bgType !== undefined) updates.bg_type = data.bgType
  if (data.bgValue !== undefined) updates.bg_value = data.bgValue
  if (data.gmbUrl !== undefined) updates.google_my_business_url = data.gmbUrl

  if (Object.keys(updates).length > 0) {
    await admin
      .from('restaurants')
      .update(updates)
      .eq('id', restaurant.id)
  }

  revalidatePath('/manager/settings')
  revalidatePath('/manager')
  return { success: true }
}

// Upload du logo vers Supabase Storage — retourne l'URL publique
export async function uploadLogoAction(formData: FormData): Promise<string | null> {
  const file = formData.get('file') as File | null
  if (!file) return null

  const admin = createAdminClient() as any
  const BUCKET = 'restaurant-logos'

  const { data: buckets } = await admin.storage.listBuckets()
  const exists = (buckets ?? []).some((b: any) => b.name === BUCKET)
  if (!exists) {
    await admin.storage.createBucket(BUCKET, { public: true })
  }

  const ext = file.name.split('.').pop() ?? 'jpg'
  const path = `logos/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

  const arrayBuffer = await file.arrayBuffer()
  const { error } = await admin.storage.from(BUCKET).upload(path, arrayBuffer, {
    contentType: file.type,
    upsert: false,
  })

  if (error) {
    console.error('uploadLogoAction error:', error.message)
    return null
  }

  const { data: urlData } = admin.storage.from(BUCKET).getPublicUrl(path)
  return urlData?.publicUrl ?? null
}
