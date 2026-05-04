'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { distanceMetres } from '@/lib/geo/proximity'
import { NEARBY_RADIUS_M } from '@/lib/hazards/constants'
import type { Hazard } from '@/lib/supabase/types'
import type { GeoPosition } from '@/lib/hooks/useGeolocation'

function isNearby(position: GeoPosition, hazard: Hazard): boolean {
  return (
    distanceMetres(position.lat, position.lng, hazard.lat, hazard.lng) <=
    NEARBY_RADIUS_M
  )
}

export function useHazardsChannel(
  position: GeoPosition | null,
  onHazard: (hazard: Hazard) => void
) {
  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel('hazards-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'hazards' },
        (payload) => {
          const hazard = payload.new as Hazard
          if (!position || !isNearby(position, hazard)) return
          onHazard(hazard)
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'hazards' },
        (payload) => {
          const hazard = payload.new as Hazard
          // Only update local state if the hazard is near us
          if (!position || !isNearby(position, hazard)) return
          onHazard(hazard)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [position, onHazard])
}
