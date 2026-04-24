'use client'
import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export type DishCategory = {
  categoryId:    string
  categoryName:  string
  categoryOrder: number
}

/**
 * Mapping `dish_id → { categoryId, categoryName, categoryOrder }` pour un
 * restaurant donné. Utilisé par la Vue Cuisine pour grouper les plats à
 * préparer par section (entrées / plats / desserts / boissons).
 *
 * On écoute aussi les changements sur `dishes` et `categories` pour que le
 * mapping reste à jour si le manager édite le menu en direct.
 */
export function useDishCategoryMap(restaurantId: string) {
  const [map, setMap] = useState<Map<string, DishCategory>>(new Map())
  const [loading, setLoading] = useState(true)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const refetch = useCallback(async () => {
    if (!restaurantId) { setLoading(false); return }

    const { data, error } = await supabase
      .from('dishes')
      .select(`
        id,
        category_id,
        categories!inner(id, name_fr, display_order, restaurant_id)
      `)
      .eq('categories.restaurant_id', restaurantId)

    if (error) {
      console.error('useDishCategoryMap:', error)
      setLoading(false)
      return
    }

    const next = new Map<string, DishCategory>()
    for (const row of (data ?? []) as any[]) {
      const cat = row.categories
      if (!cat) continue
      next.set(row.id, {
        categoryId:    cat.id,
        categoryName:  cat.name_fr ?? '—',
        categoryOrder: cat.display_order ?? 0,
      })
    }
    setMap(next)
    setLoading(false)
  }, [restaurantId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    refetch()
    if (!restaurantId) return

    const channel = supabase
      .channel(`dish-cat-${restaurantId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dishes' }, refetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, refetch)
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, refetch]) // eslint-disable-line react-hooks/exhaustive-deps

  return { map, loading, refetch }
}
