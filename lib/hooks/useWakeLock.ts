'use client'

import { useEffect, useRef } from 'react'

/** Prevents the screen from sleeping while the map is active. */
export function useWakeLock() {
  const lockRef = useRef<WakeLockSentinel | null>(null)

  useEffect(() => {
    let released = false

    async function acquire() {
      if (!('wakeLock' in navigator)) return
      try {
        lockRef.current = await navigator.wakeLock.request('screen')
        lockRef.current.addEventListener('release', () => {
          if (!released) acquire() // re-acquire if released by OS
        })
      } catch {
        // WakeLock is optional — fail silently
      }
    }

    acquire()

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') acquire()
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      released = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      lockRef.current?.release()
    }
  }, [])
}
