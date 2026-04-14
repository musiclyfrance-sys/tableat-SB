'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'

export type RestaurantInfo = {
  id: string
  name: string
  slug: string
  pack: number
  status: string
}

async function fetchRestaurantById(admin: any, id: string): Promise<RestaurantInfo | null> {
  const { data } = await admin
    .from('restaurants')
    .select('id, name, slug, pack, status')
    .eq('id', id)
    .single()
  return data ?? null
}

export async function getMyRestaurantAction(): Promise<RestaurantInfo | null> {
  const supabase = await createClient()
  const admin    = createAdminClient() as any

  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return null

  // 1. Cherche via la table users (méthode principale)
  const { data: userRow } = await admin
    .from('users')
    .select('restaurant_id')
    .eq('email', user.email)
    .eq('role', 'manager')
    .maybeSingle()

  if (userRow?.restaurant_id) {
    return fetchRestaurantById(admin, userRow.restaurant_id)
  }

  // 2. Fallback : cherche via user_metadata de l'auth user
  const authUser = user
  const metaRestaurantId = authUser.user_metadata?.restaurant_id
  if (metaRestaurantId) {
    return fetchRestaurantById(admin, metaRestaurantId)
  }

  // 3. Dernier recours : si un seul restaurant non-admin existe
  const { data: allUsers } = await admin.auth.admin.listUsers()
  const nonAdminUser = (allUsers?.users ?? []).find(
    (u: any) => u.email === user.email
  )
  if (nonAdminUser?.user_metadata?.restaurant_id) {
    return fetchRestaurantById(admin, nonAdminUser.user_metadata.restaurant_id)
  }

  return null
}
