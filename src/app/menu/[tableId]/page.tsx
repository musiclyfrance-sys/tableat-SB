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

  // Essai 1 : avec sort_order
  let { data: categories, error: catError } = await sb
    .from('categories')
    .select('*, dishes(*)')
    .eq('restaurant_id', restaurant.id)
    .order('sort_order', { ascending: true })

  // Essai 2 : sans ordering si erreur
  if (catError || !categories) {
    const fallback = await sb
      .from('categories')
      .select('*, dishes(*)')
      .eq('restaurant_id', restaurant.id)
    categories = fallback.data ?? []
  }

  const menu = (categories ?? []).map((cat: any) => ({
    ...cat,
    dishes: (cat.dishes ?? []).sort((a: any, b: any) =>
      (a.sort_order ?? a.display_order ?? 0) - (b.sort_order ?? b.display_order ?? 0)
    ),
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
