'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchNearbyHazards, mergeHazards } from '@/lib/hazards/repository'
import {
  NEARBY_RADIUS_M,
  REFETCH_DISTANCE_M,
  REFETCH_INTERVAL_MS,
} from '@/lib/hazards/constants'
import { distanceMetres } from '@/lib/geo/proximity'
import type { Hazard } from '@/lib/supabase/types'
import type { GeoPosition } from './useGeolocation'

export interface UseNearbyHazardsReturn {
  hazards: Hazard[]
  isLoading: boolean
  error: string | null
  refresh: () => void
  addOrUpdate: (hazard: Hazard) => void
}

export function useNearbyHazards(
  position: GeoPosition | null
): UseNearbyHazardsReturn {
  const [hazards, setHazards] = useState<Hazard[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lastFetchPosRef = useRef<{ lat: number; lng: number } | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchHazards = useCallback(async (lat: number, lng: number) => {
    setIsLoading(true)
    setError(null)
    try {
      const fresh = await fetchNearbyHazards(lat, lng, NEARBY_RADIUS_M)
      setHazards((prev) => mergeHazards(prev, fresh))
      lastFetchPosRef.current = { lat, lng }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load hazards')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const refresh = useCallback(() => {
    if (position) fetchHazards(position.lat, position.lng)
  }, [fetchHazards, position])

  // Fetch when position changes by more than REFETCH_DISTANCE_M
  useEffect(() => {
    if (!position) return
    const last = lastFetchPosRef.current
    const shouldFetch =
      !last ||
      distanceMetres(last.lat, last.lng, position.lat, position.lng) >
        REFETCH_DISTANCE_M

    if (shouldFetch) fetchHazards(position.lat, position.lng)
  }, [position, fetchHazards])

  // Periodic refresh
  useEffect(() => {
    intervalRef.current = setInterval(refresh, REFETCH_INTERVAL_MS)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [refresh])

  const addOrUpdate = useCallback((hazard: Hazard) => {
    setHazards((prev) => mergeHazards(prev, [hazard]))
  }, [])

  return { hazards, isLoading, error, refresh, addOrUpdate }
}
