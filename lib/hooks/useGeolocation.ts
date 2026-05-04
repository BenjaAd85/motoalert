'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export interface GeoPosition {
  lat: number
  lng: number
  accuracy: number
  heading: number | null
  speed: number | null
  timestamp: number
}

export type GeoStatus = 'idle' | 'requesting' | 'active' | 'error'

export interface UseGeolocationReturn {
  position: GeoPosition | null
  status: GeoStatus
  error: string | null
  requestPermission: () => void
}

export function useGeolocation(): UseGeolocationReturn {
  const [position, setPosition] = useState<GeoPosition | null>(null)
  const [status, setStatus] = useState<GeoStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const watchIdRef = useRef<number | null>(null)

  const stopWatch = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
  }, [])

  const startWatch = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('error')
      setError('Geolocation is not supported by your browser.')
      return
    }

    setStatus('requesting')
    setError(null)

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setStatus('active')
        setError(null)
        setPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          heading: pos.coords.heading,
          speed: pos.coords.speed,
          timestamp: pos.timestamp,
        })
      },
      (err) => {
        setStatus('error')
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError('Location permission denied. Please enable it in settings.')
            break
          case err.POSITION_UNAVAILABLE:
            setError('Location unavailable. Check your GPS signal.')
            break
          case err.TIMEOUT:
            setError('Location request timed out.')
            break
          default:
            setError('An unknown location error occurred.')
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5_000,
        timeout: 15_000,
      }
    )
  }, [])

  const requestPermission = useCallback(() => {
    stopWatch()
    startWatch()
  }, [startWatch, stopWatch])

  useEffect(() => {
    startWatch()
    return stopWatch
  }, [startWatch, stopWatch])

  return { position, status, error, requestPermission }
}
