'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getMyRestaurantAction } from '@/app/(dashboard)/getMyRestaurant'

async function getRestaurantId(): Promise<string | null> {
  const restaurant = await getMyRestaurantAction()
  return restaurant?.id ?? null
}

// ── Récupère le menu complet ─────────────────────────────────────────────────
export async function getMenuDataAction(restaurantId: string) {
  if (!restaurantId) return []
  const admin = createAdminClient() as any

  // Schéma réel : categories.name_fr, categories.display_order, dishes.is_vegetarian, dishes.is_spicy, dishes.image_url
  const { data, error } = await admin
    .from('categories')
    .select(`
      id, name_fr, emoji, display_order, is_active,
      dishes(id, name_fr, description_fr, price, is_available, is_new, is_vegetarian, is_spicy, image_url, display_order)
    `)
    .eq('restaurant_id', restaurantId)
    .order('display_order', { ascending: true })

  if (error) {
    console.error('Menu query error:', error.message)
    return []
  }

  return (data ?? []).map((cat: any) => ({
    id: cat.id,
    name: cat.name_fr ?? '',
    emoji: cat.emoji ?? '🍽️',
    isActive: cat.is_active ?? true,
    dishes: ((cat.dishes ?? []) as any[])
      .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((d: any) => ({
        id: d.id,
        name: d.name_fr ?? '',
        description: d.description_fr ?? '',
        price: d.price ?? 0,
        available: d.is_available ?? true,
        isNew: d.is_new ?? false,
        tags: [
          ...(d.is_vegetarian ? ['vege' as const] : []),
          ...(d.is_spicy      ? ['spicy' as const] : []),
        ],
        photoUrl: d.image_url ?? null,
      })),
  }))
}

// ── Toggle disponibilité d'un plat ───────────────────────────────────────────
export async function toggleDishAvailabilityAction(dishId: string, isAvailable: boolean) {
  const admin = createAdminClient() as any
  const { error } = await admin
    .from('dishes')
    .update({ is_available: isAvailable })
    .eq('id', dishId)
  return error ? { error: error.message } : { success: true }
}

// ── Créer une catégorie ──────────────────────────────────────────────────────
export async function createCategoryAction(name: string, emoji: string) {
  const admin = createAdminClient() as any
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Restaurant introuvable — reconnecte-toi.' }

  // Calcule le prochain display_order
  const { data: existing } = await admin
    .from('categories')
    .select('display_order')
    .eq('restaurant_id', restaurantId)
    .order('display_order', { ascending: false })
    .limit(1)
    .maybeSingle()

  const nextOrder = ((existing?.display_order as number) ?? 0) + 1

  const { data, error } = await admin
    .from('categories')
    .insert({
      restaurant_id: restaurantId,
      name_fr: name,
      emoji: emoji || null,
      display_order: nextOrder,
      is_active: true,
    })
    .select()
    .single()

  if (error) {
    console.error('createCategoryAction error:', error.message)
    return { error: error.message }
  }
  return { success: true, category: data }
}

// ── Créer un plat ────────────────────────────────────────────────────────────
export async function createDishAction(categoryId: string, dish: {
  name: string
  description: string
  price: number
  tags: string[]
  isNew: boolean
  photo_url?: string
}) {
  const admin = createAdminClient() as any
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé — restaurant introuvable.' }

  // Calcule le prochain display_order dans la catégorie
  const { data: existing } = await admin
    .from('dishes')
    .select('display_order')
    .eq('category_id', categoryId)
    .order('display_order', { ascending: false })
    .limit(1)
    .maybeSingle()

  const nextOrder = ((existing?.display_order as number) ?? 0) + 1

  const { data, error } = await admin
    .from('dishes')
    .insert({
      restaurant_id: restaurantId, // requis par le schéma
      category_id: categoryId,
      name_fr: dish.name,
      description_fr: dish.description || null,
      price: dish.price,
      is_available: true,
      is_new: dish.isNew,
      is_vegetarian: dish.tags.includes('vege'),
      is_spicy: dish.tags.includes('spicy'),
      display_order: nextOrder,
      image_url: dish.photo_url ?? null,
    })
    .select()
    .single()

  if (error) {
    console.error('createDishAction error:', error.message)
    return { error: error.message }
  }
  return { success: true, dish: data }
}

// ── Modifier un plat ─────────────────────────────────────────────────────────
export async function updateDishAction(dishId: string, updates: {
  name?: string
  description?: string
  price?: number
  tags?: string[]
  isNew?: boolean
  photo_url?: string | null
}) {
  const admin = createAdminClient() as any
  const mapped: Record<string, any> = {}
  if (updates.name        !== undefined) mapped.name_fr        = updates.name
  if (updates.description !== undefined) mapped.description_fr = updates.description || null
  if (updates.price       !== undefined) mapped.price          = updates.price
  if (updates.isNew       !== undefined) mapped.is_new         = updates.isNew
  if (updates.tags        !== undefined) {
    mapped.is_vegetarian = updates.tags.includes('vege')
    mapped.is_spicy      = updates.tags.includes('spicy')
  }
  if ('photo_url' in updates) mapped.image_url = updates.photo_url ?? null

  const { error } = await admin.from('dishes').update(mapped).eq('id', dishId)
  if (error) {
    console.error('updateDishAction error:', error.message)
    return { error: error.message }
  }
  return { success: true }
}

// ── Modifier une catégorie ────────────────────────────────────────────────────
export async function updateCategoryAction(catId: string, updates: {
  name?: string
  emoji?: string
  isActive?: boolean
}) {
  const admin = createAdminClient() as any
  const mapped: Record<string, any> = {}
  if (updates.name     !== undefined) mapped.name_fr   = updates.name
  if (updates.emoji    !== undefined) mapped.emoji      = updates.emoji
  if (updates.isActive !== undefined) mapped.is_active  = updates.isActive

  const { error } = await admin.from('categories').update(mapped).eq('id', catId)
  if (error) {
    console.error('updateCategoryAction error:', error.message)
    return { error: error.message }
  }
  return { success: true }
}

// ── Supprimer un plat ────────────────────────────────────────────────────────
export async function deleteDishAction(dishId: string) {
  const admin = createAdminClient() as any
  const { error } = await admin.from('dishes').delete().eq('id', dishId)
  return error ? { error: error.message } : { success: true }
}

// ── Supprimer une catégorie ──────────────────────────────────────────────────
export async function deleteCategoryAction(categoryId: string) {
  const admin = createAdminClient() as any
  // Supprime les plats d'abord (contrainte FK)
  await admin.from('dishes').delete().eq('category_id', categoryId)
  const { error } = await admin.from('categories').delete().eq('id', categoryId)
  return error ? { error: error.message } : { success: true }
}
