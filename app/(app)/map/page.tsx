'use client'

import { useCallback, useState } from 'react'
import dynamic from 'next/dynamic'
import { useGeolocation } from '@/lib/hooks/useGeolocation'
import { useNearbyHazards } from '@/lib/hooks/useNearbyHazards'
import { useProximityAlertWithDismiss } from '@/lib/hooks/useProximityAlerts'
import { useWakeLock } from '@/lib/hooks/useWakeLock'
import { useHazardsChannel } from '@/lib/realtime/useHazardsChannel'
import { ReportSheet } from '@/components/report/ReportSheet'
import { ProximityAlert } from '@/components/alerts/ProximityAlert'
import { HazardDetailSheet } from '@/components/map/HazardDetailSheet'
import { HAZARD_META } from '@/lib/hazards/constants'
import { distanceMetres } from '@/lib/geo/proximity'
import { createClient } from '@/lib/supabase/client'
import type { Hazard } from '@/lib/supabase/types'

const MapCanvas = dynamic(
  () => import('@/components/map/MapCanvas').then((m) => m.MapCanvas),
  { ssr: false, loading: () => <MapLoadingScreen /> }
)

function MapLoadingScreen() {
  return (
    <div className="absolute inset-0 bg-hud-bg flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-4 font-mono text-hud-primary animate-pulse">⬡</div>
        <p className="font-mono text-hud-primary/60 text-xs tracking-[0.3em] uppercase">
          Initialising HUD…
        </p>
      </div>
    </div>
  )
}

type UIState =
  | { type: 'idle' }
  | { type: 'reporting'; lat: number; lng: number }
  | { type: 'hazard_detail'; hazard: Hazard }

export default function MapPage() {
  useWakeLock()

  const { position, status: geoStatus, error: geoError, requestPermission } = useGeolocation()
  const { hazards, addOrUpdate } = useNearbyHazards(position)
  const [alert, dismissAlert] = useProximityAlertWithDismiss(hazards, position)
  const [ui, setUi] = useState<UIState>({ type: 'idle' })

  const handleRealtimeHazard = useCallback(
    (hazard: Hazard) => addOrUpdate(hazard),
    [addOrUpdate]
  )
  useHazardsChannel(position, handleRealtimeHazard)

  const handleMapClick = useCallback((lat: number, lng: number) => {
    if (ui.type === 'hazard_detail') {
      setUi({ type: 'idle' })
      return
    }
    setUi({ type: 'reporting', lat, lng })
  }, [ui.type])

  const handleHazardClick = useCallback((hazard: Hazard) => {
    setUi({ type: 'hazard_detail', hazard })
  }, [])

  const handleReportSuccess = useCallback(() => {
    setUi({ type: 'idle' })
  }, [])

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  const hazardCount = hazards.length

  return (
    <div className="relative w-full h-screen overflow-hidden bg-hud-bg">
      <MapCanvas
        hazards={hazards}
        position={position}
        onMapClick={handleMapClick}
        onHazardClick={handleHazardClick}
      />

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 pt-4 pb-2 pointer-events-none">
        {/* Brand */}
        <div className="pointer-events-auto flex items-center gap-2 bg-hud-surface/90 backdrop-blur border border-hud-border rounded-lg px-3 py-2">
          <span className="text-hud-primary text-base">⬡</span>
          <span className="font-hud font-bold text-sm tracking-[0.15em] text-hud-text uppercase">
            MotoAlert
          </span>
          {hazardCount > 0 && (
            <span className="bg-hud-primary text-hud-bg text-xs font-bold font-mono px-2 py-0.5 rounded-sm tracking-wider">
              +{hazardCount} ACTIVE
            </span>
          )}
        </div>

        {/* Status indicators */}
        <div className="pointer-events-auto flex gap-2">
          <div className={`
            border rounded-lg px-3 py-2 font-mono text-xs tracking-wider
            ${geoStatus === 'active'
              ? 'bg-hud-surface/90 border-hud-primary/40 text-hud-primary'
              : 'bg-hud-surface/90 border-hud-border text-hud-text-muted'
            }
          `}>
            {geoStatus === 'active' ? '◉ GPS' : geoStatus === 'requesting' ? '◌ GPS' : '✕ GPS'}
          </div>

          <button
            onClick={handleSignOut}
            className="bg-hud-surface/90 backdrop-blur border border-hud-border rounded-lg px-3 py-2 text-hud-text-dim hover:text-hud-text text-xs font-mono tracking-wider transition-colors"
          >
            EXIT
          </button>
        </div>
      </div>

      {/* GPS error banner */}
      {geoError && (
        <div className="absolute top-20 left-4 right-4 z-20 bg-hud-secondary/20 border border-hud-secondary/50 backdrop-blur rounded-lg px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-hud-secondary text-xs font-mono flex-1 tracking-wide">{geoError}</p>
          <button
            onClick={requestPermission}
            className="text-hud-bg text-xs font-bold font-mono bg-hud-secondary rounded px-3 py-1.5 tracking-wider"
          >
            RETRY
          </button>
        </div>
      )}

      {/* Hazard legend */}
      <HazardLegend hazards={hazards} position={position} />

      {/* Bottom CTA */}
      {ui.type === 'idle' && geoStatus === 'active' && (
        <div className="absolute bottom-8 left-4 right-4 z-20 flex justify-center">
          <button
            className="bg-hud-primary text-hud-bg font-bold font-hud text-sm tracking-[0.15em] uppercase px-6 py-3.5 rounded-lg w-full max-w-sm flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-glow-primary"
            onClick={() => {
              if (position) setUi({ type: 'reporting', lat: position.lat, lng: position.lng })
            }}
          >
            <span>◎</span> Report Checkpoint Here
          </button>
        </div>
      )}

      {/* Sheets */}
      {ui.type === 'reporting' && (
        <>
          <div
            className="absolute inset-0 z-20 bg-black/60"
            onClick={() => setUi({ type: 'idle' })}
          />
          <ReportSheet
            lat={ui.lat}
            lng={ui.lng}
            onSuccess={handleReportSuccess}
            onCancel={() => setUi({ type: 'idle' })}
          />
        </>
      )}

      {ui.type === 'hazard_detail' && (
        <>
          <div
            className="absolute inset-0 z-20 bg-black/60"
            onClick={() => setUi({ type: 'idle' })}
          />
          <HazardDetailSheet
            hazard={ui.hazard}
            distanceM={
              position
                ? distanceMetres(position.lat, position.lng, ui.hazard.lat, ui.hazard.lng)
                : undefined
            }
            onClose={() => setUi({ type: 'idle' })}
          />
        </>
      )}

      {alert && <ProximityAlert alert={alert} onDismiss={dismissAlert} />}
    </div>
  )
}

// ─── Hazard Legend ────────────────────────────────────────────────────────────

function HazardLegend({
  hazards,
  position,
}: {
  hazards: Hazard[]
  position: { lat: number; lng: number } | null
}) {
  const [expanded, setExpanded] = useState(false)

  const sorted = position
    ? [...hazards].sort((a, b) =>
        distanceMetres(position.lat, position.lng, a.lat, a.lng) -
        distanceMetres(position.lat, position.lng, b.lat, b.lng)
      )
    : hazards

  const closest = sorted.slice(0, 5)

  if (closest.length === 0) return null

  return (
    <div className="absolute top-20 left-4 z-20">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="bg-hud-surface/90 backdrop-blur border border-hud-primary/30 rounded-lg px-3 py-2 text-xs flex items-center gap-2 font-mono tracking-wider"
      >
        <span className="text-hud-primary">▲</span>
        <span className="text-hud-text font-bold">{hazards.length} ALERT{hazards.length !== 1 ? 'S' : ''}</span>
        <span className="text-hud-text-muted">{expanded ? '▴' : '▾'}</span>
      </button>

      {expanded && (
        <div className="mt-1 bg-hud-surface/95 backdrop-blur border border-hud-border rounded-lg overflow-hidden shadow-2xl w-52">
          {closest.map((h) => {
            const meta = HAZARD_META[h.hazard_type]
            const dist = position
              ? Math.round(distanceMetres(position.lat, position.lng, h.lat, h.lng))
              : null
            return (
              <div
                key={h.id}
                className="flex items-center gap-3 px-3 py-2.5 border-b border-hud-border last:border-0"
                style={{ borderLeftColor: meta.color, borderLeftWidth: 2 }}
              >
                <span className="font-mono text-xs" style={{ color: meta.color }}>
                  {meta.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-hud-text text-xs font-bold tracking-wider truncate">
                    {meta.shortLabel}
                  </p>
                  {dist !== null && (
                    <p className="text-hud-text-dim font-mono text-xs">{dist}M</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
