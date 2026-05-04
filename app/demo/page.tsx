'use client'

import { useCallback, useState } from 'react'
import dynamic from 'next/dynamic'
import { ProximityAlert } from '@/components/alerts/ProximityAlert'
import { HazardDetailSheet } from '@/components/map/HazardDetailSheet'
import { ReportSheet } from '@/components/report/ReportSheet'
import { HAZARD_META } from '@/lib/hazards/constants'
import { distanceMetres } from '@/lib/geo/proximity'
import type { Hazard } from '@/lib/supabase/types'

const MapCanvas = dynamic(
  () => import('@/components/map/MapCanvas').then((m) => m.MapCanvas),
  { ssr: false, loading: () => <LoadingScreen /> }
)

function LoadingScreen() {
  return (
    <div className="absolute inset-0 bg-hud-bg flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-4 text-hud-primary font-mono animate-pulse">⬡</div>
        <p className="font-mono text-hud-primary/60 text-xs tracking-[0.3em] uppercase">
          Initialising HUD…
        </p>
      </div>
    </div>
  )
}

// Mock data — no Supabase required
const MOCK_POSITION = { lat: 48.8566, lng: 2.3522, heading: 45, accuracy: 10, speed: 0, timestamp: Date.now() }

const MOCK_HAZARDS: Hazard[] = [
  {
    id: '1',
    reporter_id: 'demo',
    hazard_type: 'police_check',
    lat: 48.858,
    lng: 2.354,
    note: 'Tactical mobile speed enforcement unit active near the North Bend tunnel entrance. High visibility reported.',
    confirm_count: 12,
    dismiss_count: 1,
    created_at: new Date(Date.now() - 5 * 60_000).toISOString(),
    expires_at: new Date(Date.now() + 55 * 60_000).toISOString(),
    is_active: true,
    geohash5: 'u09wj',
    location: null,
  },
  {
    id: '2',
    reporter_id: 'demo',
    hazard_type: 'radar_trap',
    lat: 48.854,
    lng: 2.349,
    note: null,
    confirm_count: 4,
    dismiss_count: 0,
    created_at: new Date(Date.now() - 9 * 60_000).toISOString(),
    expires_at: new Date(Date.now() + 51 * 60_000).toISOString(),
    is_active: true,
    geohash5: 'u09wj',
    location: null,
  },
  {
    id: '3',
    reporter_id: 'demo',
    hazard_type: 'accident',
    lat: 48.861,
    lng: 2.356,
    note: 'Lane 2, Junction 12',
    confirm_count: 8,
    dismiss_count: 2,
    created_at: new Date(Date.now() - 15 * 60_000).toISOString(),
    expires_at: new Date(Date.now() + 45 * 60_000).toISOString(),
    is_active: true,
    geohash5: 'u09wj',
    location: null,
  },
  {
    id: '4',
    reporter_id: 'demo',
    hazard_type: 'speed_camera',
    lat: 48.853,
    lng: 2.358,
    note: null,
    confirm_count: 24,
    dismiss_count: 3,
    created_at: new Date(Date.now() - 42 * 60_000).toISOString(),
    expires_at: new Date(Date.now() + 18 * 60_000).toISOString(),
    is_active: true,
    geohash5: 'u09wj',
    location: null,
  },
]

type UIState =
  | { type: 'idle' }
  | { type: 'reporting'; lat: number; lng: number }
  | { type: 'hazard_detail'; hazard: Hazard }
  | { type: 'alert' }

export default function DemoPage() {
  const [ui, setUi] = useState<UIState>({ type: 'idle' })
  const [legendExpanded, setLegendExpanded] = useState(false)

  const handleMapClick = useCallback((lat: number, lng: number) => {
    if (ui.type === 'hazard_detail') { setUi({ type: 'idle' }); return }
    setUi({ type: 'reporting', lat, lng })
  }, [ui.type])

  const handleHazardClick = useCallback((hazard: Hazard) => {
    setUi({ type: 'hazard_detail', hazard })
  }, [])

  const mockAlert = {
    hazard: MOCK_HAZARDS[0],
    distanceM: 428,
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-hud-bg">
      {/* Demo banner */}
      <div className="absolute top-0 left-0 right-0 z-50 bg-hud-tertiary/90 backdrop-blur text-hud-bg text-center font-mono text-xs py-1.5 tracking-[0.2em] uppercase font-bold">
        ◈ Demo Mode — Tap map to report · Tap markers to inspect
      </div>

      <MapCanvas
        hazards={MOCK_HAZARDS}
        position={MOCK_POSITION}
        onMapClick={handleMapClick}
        onHazardClick={handleHazardClick}
      />

      {/* Top bar */}
      <div className="absolute top-8 left-0 right-0 z-20 flex items-center justify-between px-4 pt-4 pb-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 bg-hud-surface/90 backdrop-blur border border-hud-border rounded-lg px-3 py-2">
          <span className="text-hud-primary text-base">⬡</span>
          <span className="font-hud font-bold text-sm tracking-[0.15em] text-hud-text uppercase">
            MotoAlert
          </span>
          <span className="bg-hud-primary text-hud-bg text-xs font-bold font-mono px-2 py-0.5 rounded-sm tracking-wider">
            +{MOCK_HAZARDS.length} ACTIVE
          </span>
        </div>

        <div className="pointer-events-auto flex gap-2">
          <div className="bg-hud-surface/90 backdrop-blur border border-hud-primary/40 rounded-lg px-3 py-2 font-mono text-xs tracking-wider text-hud-primary">
            ◉ GPS
          </div>
        </div>
      </div>

      {/* Hazard legend */}
      <div className="absolute top-32 left-4 z-20">
        <button
          onClick={() => setLegendExpanded(v => !v)}
          className="bg-hud-surface/90 backdrop-blur border border-hud-primary/30 rounded-lg px-3 py-2 text-xs flex items-center gap-2 font-mono tracking-wider"
        >
          <span className="text-hud-primary">▲</span>
          <span className="text-hud-text font-bold">{MOCK_HAZARDS.length} ALERTS</span>
          <span className="text-hud-text-muted">{legendExpanded ? '▴' : '▾'}</span>
        </button>

        {legendExpanded && (
          <div className="mt-1 bg-hud-surface/95 backdrop-blur border border-hud-border rounded-lg overflow-hidden shadow-2xl w-52">
            {MOCK_HAZARDS.map((h) => {
              const meta = HAZARD_META[h.hazard_type]
              const dist = Math.round(distanceMetres(MOCK_POSITION.lat, MOCK_POSITION.lng, h.lat, h.lng))
              return (
                <button
                  key={h.id}
                  onClick={() => setUi({ type: 'hazard_detail', hazard: h })}
                  className="w-full flex items-center gap-3 px-3 py-2.5 border-b border-hud-border last:border-0 hover:bg-hud-card transition-colors text-left"
                  style={{ borderLeftColor: meta.color, borderLeftWidth: 2 }}
                >
                  <span className="font-mono text-xs" style={{ color: meta.color }}>{meta.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-hud-text text-xs font-bold tracking-wider">{meta.shortLabel}</p>
                    <p className="text-hud-text-dim font-mono text-xs">{dist}M</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Demo controls */}
      <div className="absolute bottom-28 right-4 z-20 flex flex-col gap-2">
        <button
          onClick={() => setUi({ type: 'alert' })}
          className="bg-hud-surface/90 backdrop-blur border border-hud-secondary/40 rounded-lg px-3 py-2 text-hud-secondary font-mono text-xs tracking-wider text-left"
        >
          ⚠ Preview Alert
        </button>
        <button
          onClick={() => setUi({ type: 'hazard_detail', hazard: MOCK_HAZARDS[0] })}
          className="bg-hud-surface/90 backdrop-blur border border-hud-primary/40 rounded-lg px-3 py-2 text-hud-primary font-mono text-xs tracking-wider text-left"
        >
          ⬡ Hazard Detail
        </button>
        <button
          onClick={() => setUi({ type: 'reporting', lat: MOCK_POSITION.lat, lng: MOCK_POSITION.lng })}
          className="bg-hud-surface/90 backdrop-blur border border-hud-tertiary/40 rounded-lg px-3 py-2 text-hud-tertiary font-mono text-xs tracking-wider text-left"
        >
          ◎ Report Panel
        </button>
      </div>

      {/* Bottom CTA */}
      {ui.type === 'idle' && (
        <div className="absolute bottom-8 left-4 right-4 z-20 flex justify-center">
          <button
            className="bg-hud-primary text-hud-bg font-bold font-hud text-sm tracking-[0.15em] uppercase px-6 py-3.5 rounded-lg w-full max-w-sm flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-glow-primary"
            onClick={() => setUi({ type: 'reporting', lat: MOCK_POSITION.lat, lng: MOCK_POSITION.lng })}
          >
            <span>◎</span> Report Checkpoint Here
          </button>
        </div>
      )}

      {/* Sheets */}
      {ui.type === 'reporting' && (
        <>
          <div className="absolute inset-0 z-20 bg-black/60" onClick={() => setUi({ type: 'idle' })} />
          <ReportSheet
            lat={ui.lat}
            lng={ui.lng}
            onSuccess={() => setUi({ type: 'idle' })}
            onCancel={() => setUi({ type: 'idle' })}
          />
        </>
      )}

      {ui.type === 'hazard_detail' && (
        <>
          <div className="absolute inset-0 z-20 bg-black/60" onClick={() => setUi({ type: 'idle' })} />
          <HazardDetailSheet
            hazard={ui.hazard}
            distanceM={distanceMetres(MOCK_POSITION.lat, MOCK_POSITION.lng, ui.hazard.lat, ui.hazard.lng)}
            onClose={() => setUi({ type: 'idle' })}
          />
        </>
      )}

      {ui.type === 'alert' && (
        <ProximityAlert alert={mockAlert} onDismiss={() => setUi({ type: 'idle' })} />
      )}
    </div>
  )
}
