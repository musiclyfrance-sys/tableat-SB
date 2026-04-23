import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import MenuClient from './MenuClient'
import type { Database } from '@/types/database'

type TableRow      = Database['public']['Tables']['tables']['Row']
type RestaurantRow = Database['public']['Tables']['restaurants']['Row']

async function getData(qrToken: string) {
  const sb = await createClient()

  const { data: tableData } = await sb
    .from('tables')
    .select('*')
    .eq('qr_token', qrToken)
    .eq('is_active', true)
    .single()

  const table = tableData as TableRow | null
  if (!table) return null

  const { data: restaurantData } = await sb
    .from('restaurants')
    .select('*')
    .eq('id', table.restaurant_id)
    .single()

  const restaurant = restaurantData as RestaurantRow | null
  if (!restaurant) return null

  // Migration 011 : on charge aussi les groupes de modifiers et leurs options.
  // Si les tables n'existent pas encore (migration pas exécutée), on fallback
  // en silence — dishes.modifier_groups sera simplement undefined.
  const SELECT_WITH_MODS = `
    *,
    dishes (
      *,
      dish_modifier_groups (
        *,
        dish_modifier_options (*)
      )
    )
  `

  // Essai 1 : avec modifiers + display_order (colonne utilisée côté manager)
  let { data: categories, error: catError } = await sb
    .from('categories')
    .select(SELECT_WITH_MODS)
    .eq('restaurant_id', restaurant.id)
    .order('display_order', { ascending: true })

  // Essai 2 : sans ordering si erreur
  if (catError || !categories) {
    const fallback = await sb
      .from('categories')
      .select(SELECT_WITH_MODS)
      .eq('restaurant_id', restaurant.id)
    if (fallback.data) {
      categories = fallback.data
    } else {
      // Essai 3 : sans modifiers (migration 011 pas encore exécutée)
      const legacy = await sb
        .from('categories')
        .select('*, dishes(*)')
        .eq('restaurant_id', restaurant.id)
      categories = legacy.data ?? []
    }
  }

  // Tri JS de sécurité : même si la DB a trié, on re-trie par display_order
  // pour garantir l'ordre quand le fallback est utilisé.
  const menu = (categories ?? [])
    .slice()
    .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .map((cat: any) => ({
    ...cat,
    dishes: ((cat.dishes ?? []) as any[])
      .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((d: any) => ({
        ...d,
        dish_modifier_groups: ((d.dish_modifier_groups ?? []) as any[])
          .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
          .map((g: any) => ({
            ...g,
            dish_modifier_options: ((g.dish_modifier_options ?? []) as any[])
              .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0)),
          })),
      })),
  }))

  return { restaurant, table, menu }
}

export default async function MenuPage({ params }: { params: Promise<{ tableId: string }> }) {
  const { tableId } = await params
  const data = await getData(tableId)
  if (!data) notFound()
  const { restaurant, table, menu } = data!

  return (
    <MenuClient
      restaurantId={restaurant.id}
      tableId={table.id}
      qrToken={tableId}
      restaurant={restaurant}
      initialMenu={menu}
    />
  )
}
