'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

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
