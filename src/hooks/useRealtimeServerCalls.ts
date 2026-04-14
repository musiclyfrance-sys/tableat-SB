'use client'
import { useEffect, useState, useCallback, useRef } from 'react'
import { getPendingServerCallsAction } from '@/app/(dashboard)/serveur/actions'

export type ServerCall = {
  id: string
  table_id: string
  table_name: string
  reason: 'call' | 'payment_cash'
  guest_name: string | null
  status: 'pending' | 'handled'
  created_at: string
}

export function useRealtimeServerCalls(restaurantId: string) {
  const [serverCalls, setServerCalls] = useState<ServerCall[]>([])
  const [loading, setLoading] = useState(true)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const fetchCalls = useCallback(async () => {
    if (!restaurantId) { setLoading(false); return }
    const data = await getPendingServerCallsAction(restaurantId)
    setServerCalls(data)
    setLoading(false)
  }, [restaurantId])

  useEffect(() => {
    if (!restaurantId) { setLoading(false); return }
    fetchCalls()
    intervalRef.current = setInterval(fetchCalls, 3000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [restaurantId, fetchCalls])

  return { serverCalls, loading, refetch: fetchCalls }
}
