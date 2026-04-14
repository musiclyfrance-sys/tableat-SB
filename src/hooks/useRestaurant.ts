'use client'
import { useEffect, useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export type RestaurantInfo = {
  id: string
  name: string
  slug: string
  pack: number
  status: string
}

export function useRestaurant() {
  const [restaurant, setRestaurant] = useState<RestaurantInfo | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    async function fetch() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }

      const { data: userRow } = await supabase
        .from('users')
        .select('restaurant_id')
        .eq('email', user.email)
        .eq('role', 'manager')
        .maybeSingle()

      if (!userRow?.restaurant_id) { setLoading(false); return }

      const { data: rest } = await supabase
        .from('restaurants')
        .select('id, name, slug, pack, status')
        .eq('id', userRow.restaurant_id)
        .single()

      if (rest) setRestaurant(rest as RestaurantInfo)
      setLoading(false)
    }

    fetch()
  }, [])

  return { restaurant, loading }
}
