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

  const { data: categories } = await sb
    .from('categories')
    .select('*, dishes(*)')
    .eq('restaurant_id', restaurant.id)
    .eq('is_active', true)
    .order('display_order')

  const menu = (categories ?? []).map((cat: any) => ({
    ...cat,
    dishes: (cat.dishes ?? []).sort((a: any, b: any) => a.display_order - b.display_order),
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
