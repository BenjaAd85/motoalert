import type { HazardType } from '@/lib/supabase/types'

export const ALERT_RADIUS_M = 1500
export const NEARBY_RADIUS_M = 8000
export const REFETCH_DISTANCE_M = 500
export const REFETCH_INTERVAL_MS = 60_000
export const ALERT_COOLDOWN_MS = 10 * 60 * 1000

export const HAZARD_META: Record<
  HazardType,
  { label: string; shortLabel: string; emoji: string; color: string; bgColor: string; icon: string }
> = {
  police_check: {
    label: 'Police Check',
    shortLabel: 'CHECKPOINT',
    emoji: '🚔',
    color: '#FF3333',
    bgColor: 'bg-hud-secondary',
    icon: '⬡',
  },
  radar_trap: {
    label: 'Radar Trap',
    shortLabel: 'RADAR',
    emoji: '📡',
    color: '#FF7700',
    bgColor: 'bg-hud-primary',
    icon: '◎',
  },
  speed_camera: {
    label: 'Speed Camera',
    shortLabel: 'SPEED CAM',
    emoji: '📷',
    color: '#FF7700',
    bgColor: 'bg-hud-primary',
    icon: '⊙',
  },
  accident: {
    label: 'Accident',
    shortLabel: 'HAZARD',
    emoji: '⚠️',
    color: '#FFCC00',
    bgColor: 'bg-hud-tertiary',
    icon: '▲',
  },
  road_block: {
    label: 'Road Block',
    shortLabel: 'PATROL',
    emoji: '🚧',
    color: '#807360',
    bgColor: 'bg-hud-neutral',
    icon: '▬',
  },
}

export const HAZARD_TYPES = Object.keys(HAZARD_META) as HazardType[]
