'use server'

import { createAdminClient } from '@/lib/supabase/server'

export type AnalyticsData = {
  daily: { date: string; ca: number; commandes: number }[]
  peakHours: { hour: string; orders: number }[]
  topDishes: { name: string; orders: number; revenue: number }[]
  totals: {
    ca: number
    orders: number
    card: number
    cash: number
  }
}

export async function getAnalyticsDataAction(
  restaurantId: string,
  fromDate: string,
  toDate: string,
): Promise<AnalyticsData> {
  const empty: AnalyticsData = {
    daily: [],
    peakHours: Array.from({ length: 18 }, (_, i) => ({ hour: `${i + 6}h`, orders: 0 })),
    topDishes: [],
    totals: { ca: 0, orders: 0, card: 0, cash: 0 },
  }

  if (!restaurantId) return empty

  const admin = createAdminClient() as any

  const { data: orders } = await admin
    .from('orders')
    .select(`
      id, total_amount, payment_method, created_at,
      tables!inner(restaurant_id),
      order_items(quantity, dish_price, dish_name)
    `)
    .eq('tables.restaurant_id', restaurantId)
    .eq('payment_status', 'paid')   // FIX: 'paid' n'est pas un orders.status valide
    .gte('created_at', fromDate + 'T00:00:00')
    .lte('created_at', toDate + 'T23:59:59')
    .order('created_at')

  if (!orders?.length) return empty

  const dailyMap = new Map<string, { ca: number; commandes: number }>()
  const hourMap  = new Map<number, number>()
  const dishMap  = new Map<string, { orders: number; revenue: number }>()
  let cardTotal = 0, cashTotal = 0

  for (const order of orders) {
    const day    = (order.created_at as string).slice(0, 10)
    const hour   = new Date(order.created_at).getHours()
    const amount = (order.total_amount as number) ?? 0

    const daily = dailyMap.get(day) ?? { ca: 0, commandes: 0 }
    daily.ca += amount
    daily.commandes++
    dailyMap.set(day, daily)

    hourMap.set(hour, (hourMap.get(hour) ?? 0) + 1)

    if (order.payment_method === 'card') cardTotal += amount
    else cashTotal += amount

    for (const item of (order.order_items ?? []) as any[]) {
      const name    = (item.dish_name as string) ?? '—'   // FIX: dish_name stocké directement
      const qty     = (item.quantity  as number) ?? 1
      const price   = (item.dish_price as number) ?? 0    // FIX: dish_price (pas unit_price)
      const dish    = dishMap.get(name) ?? { orders: 0, revenue: 0 }
      dish.orders  += qty
      dish.revenue += qty * price
      dishMap.set(name, dish)
    }
  }

  const daily = Array.from(dailyMap.entries())
    .map(([date, d]) => ({ date, ...d }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const peakHours = Array.from({ length: 18 }, (_, i) => {
    const h = i + 6
    return { hour: `${h}h`, orders: hourMap.get(h) ?? 0 }
  })

  const topDishes = Array.from(dishMap.entries())
    .map(([name, d]) => ({ name, ...d }))
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 6)

  const ca = orders.reduce((s: number, o: any) => s + ((o.total_amount as number) ?? 0), 0)

  return {
    daily,
    peakHours,
    topDishes,
    totals: { ca, orders: orders.length, card: cardTotal, cash: cashTotal },
  }
}
