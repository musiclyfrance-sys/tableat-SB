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
    .maybeSingle()
  return data ?? null
}

export async function getMyRestaurantAction(): Promise<RestaurantInfo | null> {
  const supabase = await createClient()
  const admin    = createAdminClient() as any

  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email || !user?.id) return null

  // 1. Table users par email (méthode principale)
  const { data: byEmail } = await admin
    .from('users')
    .select('restaurant_id')
    .eq('email', user.email)
    .maybeSingle()
  if (byEmail?.restaurant_id) {
    const r = await fetchRestaurantById(admin, byEmail.restaurant_id)
    if (r) return r
  }

  // 2. Table users par auth user id
  const { data: byId } = await admin
    .from('users')
    .select('restaurant_id')
    .eq('id', user.id)
    .maybeSingle()
  if (byId?.restaurant_id) {
    const r = await fetchRestaurantById(admin, byId.restaurant_id)
    if (r) return r
  }

  // 3. Via admin.auth.admin.getUserById — données fraîches garanties (bypasse le cache JWT)
  const { data: freshData } = await admin.auth.admin.getUserById(user.id)
  const freshUser = freshData?.user

  const metaId = freshUser?.user_metadata?.restaurant_id
                 ?? freshUser?.app_metadata?.restaurant_id
  if (metaId) {
    // Répare le lien pour les prochaines fois (upsert silencieux)
    await admin.from('users').upsert(
      { email: user.email, role: 'manager', restaurant_id: metaId },
      { onConflict: 'email', ignoreDuplicates: false }
    )
    const r = await fetchRestaurantById(admin, metaId)
    if (r) return r
  }

  // 4. Si 1 seul restaurant en DB → lier automatiquement (mode demo/dev)
  const { data: allRests } = await admin
    .from('restaurants')
    .select('id, name, slug, pack, status')
    .limit(2)

  if (allRests?.length === 1) {
    // Stocke le lien pour les prochaines fois
    await admin.from('users').upsert(
      { email: user.email, role: 'manager', restaurant_id: allRests[0].id },
      { onConflict: 'email', ignoreDuplicates: false }
    )
    await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { restaurant_id: allRests[0].id },
      app_metadata:  { restaurant_id: allRests[0].id },
    })
    return allRests[0]
  }

  return null
}
