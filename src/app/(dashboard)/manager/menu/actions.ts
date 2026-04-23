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

  // Schéma réel : categories.name_fr, categories.display_order, categories.image_url,
  // dishes.is_vegetarian, dishes.is_spicy, dishes.image_url, dishes.display_order
  const { data, error } = await admin
    .from('categories')
    .select(`
      id, name_fr, emoji, image_url, display_order, is_active,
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
    emoji: cat.emoji ?? null,       // gardé pour migration progressive, UI manager n'en parle plus
    imageUrl: cat.image_url ?? null,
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
export async function createCategoryAction(
  name: string,
  opts: { imageUrl?: string | null; emoji?: string | null } = {},
) {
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
      emoji: opts.emoji ?? null,         // conservé pour rétro-compatibilité
      image_url: opts.imageUrl ?? null,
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
  emoji?: string | null
  imageUrl?: string | null
  isActive?: boolean
}) {
  const admin = createAdminClient() as any
  const mapped: Record<string, any> = {}
  if (updates.name     !== undefined) mapped.name_fr   = updates.name
  if ('emoji' in updates)             mapped.emoji     = updates.emoji ?? null
  if ('imageUrl' in updates)          mapped.image_url = updates.imageUrl ?? null
  if (updates.isActive !== undefined) mapped.is_active = updates.isActive

  const { error } = await admin.from('categories').update(mapped).eq('id', catId)
  if (error) {
    console.error('updateCategoryAction error:', error.message)
    return { error: error.message }
  }
  return { success: true }
}

// ── Réorganisation par drag-and-drop ─────────────────────────────────────────
// Toutes les fonctions de réorganisation prennent la liste ORDONNÉE des ids
// et écrivent display_order = index pour chaque item.
// ─────────────────────────────────────────────────────────────────────────────

export async function reorderCategoriesAction(orderedIds: string[]) {
  const admin = createAdminClient() as any
  const restaurantId = await getRestaurantId()
  if (!restaurantId) return { error: 'Restaurant introuvable' }

  // Update en série (Supabase n'a pas de UPDATE … FROM VALUES simple sans RPC)
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await admin
      .from('categories')
      .update({ display_order: i })
      .eq('id', orderedIds[i])
      .eq('restaurant_id', restaurantId)
    if (error) {
      console.error('reorderCategoriesAction error:', error.message)
      return { error: error.message }
    }
  }
  return { success: true }
}

export async function reorderDishesAction(categoryId: string, orderedIds: string[]) {
  const admin = createAdminClient() as any
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await admin
      .from('dishes')
      .update({ display_order: i })
      .eq('id', orderedIds[i])
      .eq('category_id', categoryId)
    if (error) {
      console.error('reorderDishesAction error:', error.message)
      return { error: error.message }
    }
  }
  return { success: true }
}

export async function reorderModifierGroupsAction(dishId: string, orderedIds: string[]) {
  const admin = createAdminClient() as any
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await admin
      .from('dish_modifier_groups')
      .update({ display_order: i })
      .eq('id', orderedIds[i])
      .eq('dish_id', dishId)
    if (error) {
      console.error('reorderModifierGroupsAction error:', error.message)
      return { error: error.message }
    }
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

// ═══════════════════════════════════════════════════════════════════════════
// Modifiers / add-ons (migration 011)
// ═══════════════════════════════════════════════════════════════════════════

// Forme simplifiée pour l'UI — le manager voit groupes + options ensemble
export type ManagerModifierOption = {
  id?: string           // présent = update, absent = create
  name: string
  priceDelta: number
  displayOrder?: number
  isAvailable?: boolean
}

export type ManagerModifierGroup = {
  id?: string
  name: string
  subtitle?: string | null
  selectionMode: 'single' | 'multi'
  isRequired: boolean
  minSelect?: number
  maxSelect?: number | null
  displayOrder?: number
  options: ManagerModifierOption[]
}

// ── Récupère tous les groupes + options d'un plat ─────────────────────────
export async function getDishModifiersAction(dishId: string): Promise<
  { groups: Array<ManagerModifierGroup & { id: string; options: Array<ManagerModifierOption & { id: string }> }> }
  | { error: string }
> {
  const admin = createAdminClient() as any
  const { data: groups, error: gErr } = await admin
    .from('dish_modifier_groups')
    .select('*, dish_modifier_options(*)')
    .eq('dish_id', dishId)
    .order('display_order', { ascending: true })

  if (gErr) return { error: gErr.message }

  const mapped = ((groups ?? []) as any[]).map((g) => ({
    id: g.id as string,
    name: (g.name_fr ?? '') as string,
    subtitle: (g.subtitle_fr ?? null) as string | null,
    selectionMode: (g.selection_mode ?? 'single') as 'single' | 'multi',
    isRequired: !!g.is_required,
    minSelect: (g.min_select ?? 0) as number,
    maxSelect: (g.max_select ?? null) as number | null,
    displayOrder: (g.display_order ?? 0) as number,
    options: ((g.dish_modifier_options ?? []) as any[])
      .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((o: any) => ({
        id: o.id as string,
        name: (o.name_fr ?? '') as string,
        priceDelta: Number(o.price_delta ?? 0),
        displayOrder: (o.display_order ?? 0) as number,
        isAvailable: o.is_available !== false,
      })),
  }))

  return { groups: mapped }
}

// ── Upsert d'un groupe + ses options (full replace pour les options) ──────
// Pratique pour l'UI manager : le formulaire envoie l'état complet du groupe.
export async function upsertModifierGroupAction(
  dishId: string,
  group: ManagerModifierGroup
): Promise<{ success?: boolean; error?: string; groupId?: string }> {
  const admin = createAdminClient() as any

  // Garde-fous : min/max cohérents
  const minSelect = Math.max(0, group.minSelect ?? 0)
  const maxSelect = group.selectionMode === 'single'
    ? 1
    : (group.maxSelect ?? null)

  const payload = {
    dish_id: dishId,
    name_fr: group.name,
    subtitle_fr: group.subtitle ?? null,
    selection_mode: group.selectionMode,
    is_required: !!group.isRequired,
    min_select: group.selectionMode === 'single' ? (group.isRequired ? 1 : 0) : minSelect,
    max_select: maxSelect,
    display_order: group.displayOrder ?? 0,
    updated_at: new Date().toISOString(),
  }

  let groupId: string | undefined = group.id

  if (groupId) {
    const { error } = await admin
      .from('dish_modifier_groups')
      .update(payload)
      .eq('id', groupId)
    if (error) return { error: error.message }
  } else {
    const { data, error } = await admin
      .from('dish_modifier_groups')
      .insert(payload)
      .select('id')
      .single()
    if (error || !data?.id) return { error: error?.message ?? 'insert failed' }
    groupId = data.id as string
  }

  // Options : replace-all par simplicité d'UX. On supprime les options absentes
  // du payload, on upsert le reste.
  const keptIds = group.options.map((o) => o.id).filter(Boolean) as string[]
  if (keptIds.length > 0) {
    await admin
      .from('dish_modifier_options')
      .delete()
      .eq('group_id', groupId)
      .not('id', 'in', `(${keptIds.join(',')})`)
  } else {
    await admin.from('dish_modifier_options').delete().eq('group_id', groupId)
  }

  for (let i = 0; i < group.options.length; i++) {
    const opt = group.options[i]
    const optPayload = {
      group_id: groupId,
      name_fr: opt.name,
      price_delta: opt.priceDelta ?? 0,
      display_order: opt.displayOrder ?? i,
      is_available: opt.isAvailable !== false,
      updated_at: new Date().toISOString(),
    }
    if (opt.id) {
      await admin.from('dish_modifier_options').update(optPayload).eq('id', opt.id)
    } else {
      await admin.from('dish_modifier_options').insert(optPayload)
    }
  }

  return { success: true, groupId }
}

// ── Supprimer un groupe (cascade sur options) ─────────────────────────────
export async function deleteModifierGroupAction(groupId: string): Promise<{ success?: boolean; error?: string }> {
  const admin = createAdminClient() as any
  const { error } = await admin.from('dish_modifier_groups').delete().eq('id', groupId)
  return error ? { error: error.message } : { success: true }
}
