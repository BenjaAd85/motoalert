'use client'

import { useEffect, useRef, useState } from 'react'
import type { Map as MapLibreMap, MapMouseEvent, Marker } from 'maplibre-gl'
import { HAZARD_META } from '@/lib/hazards/constants'
import type { Hazard } from '@/lib/supabase/types'
import type { GeoPosition } from '@/lib/hooks/useGeolocation'

interface MapCanvasProps {
  hazards: Hazard[]
  position: GeoPosition | null
  onMapClick: (lat: number, lng: number) => void
  onHazardClick: (hazard: Hazard) => void
}

export function MapCanvas({
  hazards,
  position,
  onMapClick,
  onHazardClick,
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const userMarkerRef = useRef<Marker | null>(null)
  const hazardMarkersRef = useRef<Map<string, Marker>>(new Map())
  const [mapReady, setMapReady] = useState(false)

  // Initialise map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    let map: MapLibreMap

    async function init() {
      const ML = await import('maplibre-gl')
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('maplibre-gl/dist/maplibre-gl.css')

      const initialCenter: [number, number] = [2.3522, 48.8566] // Paris fallback

      map = new ML.Map({
        container: containerRef.current!,
        style: {
          version: 8,
          sources: {
            'osm-tiles': {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '© OpenStreetMap contributors',
            },
          },
          layers: [
            {
              id: 'osm-tiles',
              type: 'raster',
              source: 'osm-tiles',
            },
          ],
        },
        center: initialCenter,
        zoom: 14,
        attributionControl: false,
      })

      map.addControl(new ML.AttributionControl({ compact: true }), 'bottom-left')
      map.addControl(new ML.NavigationControl({ showCompass: true }), 'top-right')

      map.on('click', (e: MapMouseEvent) => {
        onMapClick(e.lngLat.lat, e.lngLat.lng)
      })

      map.on('load', () => setMapReady(true))
      mapRef.current = map
    }

    init()

    return () => {
      map?.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update user location marker
  useEffect(() => {
    if (!mapReady || !mapRef.current || !position) return

    const pos = position // narrowed for async closure
    const map = mapRef.current

    async function updateUserMarker() {
      const ML = await import('maplibre-gl')

      if (userMarkerRef.current) {
        userMarkerRef.current.setLngLat([pos.lng, pos.lat])
      } else {
        const el = document.createElement('div')
        el.style.cssText = `
          width: 20px; height: 20px; border-radius: 50%;
          background: #3B82F6; border: 3px solid white;
          box-shadow: 0 0 0 2px #3B82F6;
        `

        userMarkerRef.current = new ML.Marker({ element: el })
          .setLngLat([pos.lng, pos.lat])
          .addTo(map)

        map.flyTo({
          center: [pos.lng, pos.lat],
          zoom: 15,
          duration: 1200,
        })
      }
    }

    updateUserMarker()
  }, [mapReady, position])

  // Sync hazard markers
  useEffect(() => {
    if (!mapReady || !mapRef.current) return

    const map = mapRef.current

    async function syncMarkers() {
      const ML = await import('maplibre-gl')
      const existing = hazardMarkersRef.current
      const currentIds = new Set(hazards.map((h) => h.id))

      // Remove stale markers
      for (const [id, marker] of existing) {
        if (!currentIds.has(id)) {
          marker.remove()
          existing.delete(id)
        }
      }

      // Add new markers
      for (const hazard of hazards) {
        if (existing.has(hazard.id)) continue
        const meta = HAZARD_META[hazard.hazard_type]

        const el = document.createElement('div')
        el.innerHTML = `
          <div style="
            width: 44px; height: 44px; border-radius: 50%;
            background: ${meta.color}; border: 3px solid white;
            display: flex; align-items: center; justify-content: center;
            font-size: 20px; cursor: pointer;
            box-shadow: 0 2px 8px rgba(0,0,0,0.4);
            transition: transform 0.15s;
          " title="${meta.label}">${meta.emoji}</div>
        `
        el.style.cssText = 'width: 44px; height: 44px;'
        el.addEventListener('mouseenter', () => {
          const child = el.firstElementChild as HTMLElement | null
          if (child) child.style.transform = 'scale(1.2)'
        })
        el.addEventListener('mouseleave', () => {
          const child = el.firstElementChild as HTMLElement | null
          if (child) child.style.transform = 'scale(1)'
        })
        el.addEventListener('click', (e) => {
          e.stopPropagation()
          onHazardClick(hazard)
        })

        const marker = new ML.Marker({ element: el, anchor: 'center' })
          .setLngLat([hazard.lng, hazard.lat])
          .addTo(map)

        existing.set(hazard.id, marker)
      }
    }

    syncMarkers()
  }, [mapReady, hazards, onHazardClick])

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full"
      style={{ touchAction: 'none' }}
    />
  )
}
