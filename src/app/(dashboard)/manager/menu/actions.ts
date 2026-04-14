'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getMyRestaurantAction } from '@/app/(dashboard)/getMyRestaurant'

async function getRestaurantId(): Promise<string | null> {
  const restaurant = await getMyRestaurantAction()
  return restaurant?.id ?? null
}

export async function getMenuDataAction(restaurantId: string) {
  if (!restaurantId) return []
  const admin = createAdminClient() as any

  // Essai avec sort_order
  let { data, error } = await admin
    .from('categories')
    .select(`
      id, name, emoji, sort_order,
      dishes(id, name_fr, description_fr, price, is_available, is_new, tags, photo_url, sort_order)
    `)
    .eq('restaurant_id', restaurantId)
    .order('sort_order', { ascending: true })

  // Si erreur (sort_order absent ou autre), essai sans ordering
  if (error) {
    console.error('Menu query error (with sort_order):', error.message)
    const fallback = await admin
      .from('categories')
      .select(`
        id, name, emoji,
        dishes(id, name_fr, description_fr, price, is_available, is_new, tags, photo_url)
      `)
      .eq('restaurant_id', restaurantId)
    data = fallback.data
    if (fallback.error) {
      console.error('Menu query error (fallback):', fallback.error.message)
      return []
    }
  }

  return (data ?? []).map((cat: any) => ({
    id: cat.id,
    name: cat.name ?? '',
    emoji: cat.emoji ?? '🍽️',
    dishes: (cat.dishes ?? []).map((d: any) => ({
      id: d.id,
      name: d.name_fr ?? '',
      description: d.description_fr ?? '',
      price: d.price ?? 0,
      available: d.is_available ?? true,
      isNew: d.is_new ?? false,
      tags: Array.isArray(d.tags) ? d.tags : [],
      photoUrl: d.photo_url ?? null,
    })),
  }))
}

export async function toggleDishAvailabilityAction(dishId: string, isAvailable: boolean) {
  const admin = createAdminClient() as any
  const { error } = await admin
    .from('dishes')
    .update({ is_available: isAvailable })
    .eq('id', dishId)
  return error ? { error: error.message } : { success: true }
}

export async function createCategoryAction(name: string, emoji: string) {
  const admin = createAdminClient() as any
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Non autorisé.' }

  const { data: existing } = await admin
    .from('categories')
    .select('sort_order')
    .eq('restaurant_id', restaurantId)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle()

  const nextOrder = ((existing?.sort_order as number) ?? 0) + 1

  const { data, error } = await admin
    .from('categories')
    .insert({ restaurant_id: restaurantId, name, emoji, sort_order: nextOrder })
    .select()
    .single()

  return error ? { error: error.message } : { success: true, category: data }
}

export async function createDishAction(categoryId: string, dish: {
  name: string
  description: string
  price: number
  tags: string[]
  isNew: boolean
}) {
  const admin = createAdminClient() as any
  const { data, error } = await admin
    .from('dishes')
    .insert({
      category_id: categoryId,
      name_fr: dish.name,
      description_fr: dish.description,
      price: dish.price,
      is_available: true,
      is_new: dish.isNew,
      tags: dish.tags,
    })
    .select()
    .single()

  return error ? { error: error.message } : { success: true, dish: data }
}

export async function updateDishAction(dishId: string, updates: {
  name?: string
  description?: string
  price?: number
  tags?: string[]
  isNew?: boolean
}) {
  const admin = createAdminClient() as any
  const mapped: any = {}
  if (updates.name !== undefined) mapped.name_fr = updates.name
  if (updates.description !== undefined) mapped.description_fr = updates.description
  if (updates.price !== undefined) mapped.price = updates.price
  if (updates.tags !== undefined) mapped.tags = updates.tags
  if (updates.isNew !== undefined) mapped.is_new = updates.isNew

  const { error } = await admin.from('dishes').update(mapped).eq('id', dishId)
  return error ? { error: error.message } : { success: true }
}

export async function deleteDishAction(dishId: string) {
  const admin = createAdminClient() as any
  const { error } = await admin.from('dishes').delete().eq('id', dishId)
  return error ? { error: error.message } : { success: true }
}

export async function deleteCategoryAction(categoryId: string) {
  const admin = createAdminClient() as any
  // Delete dishes first
  await admin.from('dishes').delete().eq('category_id', categoryId)
  const { error } = await admin.from('categories').delete().eq('id', categoryId)
  return error ? { error: error.message } : { success: true }
}
