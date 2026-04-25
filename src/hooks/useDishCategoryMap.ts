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

    // Avril 2026 — refacto : au lieu de faire une seule requête avec join filtré
    // sur une relation (`categories!inner(...)` + `.eq('categories.restaurant_id', ...)`),
    // qui retournait par moments un tableau vide selon la version de PostgREST
    // (→ tous les plats finissaient dans la case "Autres" de la Vue Cuisine en
    // mode "Par section"), on fait deux requêtes simples filtrées sur la table
    // de base et on fusionne côté JS. Beaucoup plus prévisible.
    const [dishesRes, categoriesRes] = await Promise.all([
      supabase
        .from('dishes')
        .select('id, category_id')
        .eq('restaurant_id', restaurantId),
      supabase
        .from('categories')
        .select('id, name_fr, display_order')
        .eq('restaurant_id', restaurantId),
    ])

    if (dishesRes.error) {
      console.error('useDishCategoryMap — dishes:', dishesRes.error)
      setLoading(false)
      return
    }
    if (categoriesRes.error) {
      console.error('useDishCategoryMap — categories:', categoriesRes.error)
      setLoading(false)
      return
    }

    // Index categoryId -> { categoryName, categoryOrder }
    const catIndex = new Map<string, Omit<DishCategory, 'categoryId'>>()
    for (const c of (categoriesRes.data ?? []) as any[]) {
      catIndex.set(c.id, {
        categoryName:  c.name_fr ?? '—',
        categoryOrder: c.display_order ?? 0,
      })
    }

    // Puis pour chaque plat, on retrouve sa catégorie
    const next = new Map<string, DishCategory>()
    for (const d of (dishesRes.data ?? []) as any[]) {
      if (!d.category_id) continue  // plat sans catégorie → ignoré
      const cat = catIndex.get(d.category_id)
      if (!cat) continue             // catégorie orpheline / supprimée → ignoré
      next.set(d.id, {
        categoryId:    d.category_id,
        categoryName:  cat.categoryName,
        categoryOrder: cat.categoryOrder,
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
