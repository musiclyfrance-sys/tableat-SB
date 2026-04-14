'use client'
import { useEffect, useState } from 'react'
import { getMyRestaurantAction } from '@/app/(dashboard)/getMyRestaurant'

export type RestaurantInfo = {
  id: string
  name: string
  slug: string
  pack: number
  status: string
}

export function useRestaurant() {
  const [restaurant, setRestaurant] = useState<RestaurantInfo | null>(null)
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    getMyRestaurantAction()
      .then((r) => setRestaurant(r))
      .finally(() => setLoading(false))
  }, [])

  return { restaurant, loading }
}
