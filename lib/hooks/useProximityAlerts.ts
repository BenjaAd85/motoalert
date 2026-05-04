'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { distanceMetres, isAhead } from '@/lib/geo/proximity'
import { ALERT_COOLDOWN_MS, ALERT_RADIUS_M } from '@/lib/hazards/constants'
import type { Hazard } from '@/lib/supabase/types'
import type { GeoPosition } from './useGeolocation'

export interface ProximityAlert {
  hazard: Hazard
  distanceM: number
}

export function useProximityAlertWithDismiss(
  hazards: Hazard[],
  position: GeoPosition | null
): [ProximityAlert | null, () => void] {
  const [activeAlert, setActiveAlert] = useState<ProximityAlert | null>(null)
  const lastAlertedRef = useRef<Map<string, number>>(new Map())

  const dismiss = useCallback(() => setActiveAlert(null), [])

  useEffect(() => {
    if (!position) return

    const now = Date.now()

    for (const hazard of hazards) {
      const lastAlerter = lastAlertedRef.current.get(hazard.id) ?? 0
      if (now - lastAlerter < ALERT_COOLDOWN_MS) continue

      const dist = distanceMetres(
        position.lat,
        position.lng,
        hazard.lat,
        hazard.lng
      )
      if (dist > ALERT_RADIUS_M) continue

      if (
        !isAhead(
          position.lat,
          position.lng,
          position.heading,
          hazard.lat,
          hazard.lng
        )
      )
        continue

      lastAlertedRef.current.set(hazard.id, now)
      setActiveAlert({ hazard, distanceM: Math.round(dist) })
      if (navigator.vibrate) navigator.vibrate([200, 100, 200])
      break
    }
  }, [hazards, position])

  return [activeAlert, dismiss]
}
