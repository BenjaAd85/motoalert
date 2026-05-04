'use client'

import { useEffect } from 'react'
import { HAZARD_META } from '@/lib/hazards/constants'
import { formatDistance } from '@/lib/utils'
import type { ProximityAlert as AlertType } from '@/lib/hooks/useProximityAlerts'

interface ProximityAlertProps {
  alert: AlertType
  onDismiss: () => void
}

const AUTO_DISMISS_MS = 8_000

export function ProximityAlert({ alert, onDismiss }: ProximityAlertProps) {
  const meta = HAZARD_META[alert.hazard.hazard_type]

  useEffect(() => {
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS)
    return () => clearTimeout(timer)
  }, [alert, onDismiss])

  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center pointer-events-none pb-8 px-4">
      <div
        className="pointer-events-auto w-full max-w-sm rounded-xl overflow-hidden shadow-2xl border"
        style={{
          backgroundColor: '#211C14',
          borderColor: meta.color,
          borderTopWidth: 3,
          boxShadow: `0 0 40px ${meta.color}55`,
        }}
        onClick={onDismiss}
        role="alertdialog"
        aria-label={`${meta.shortLabel} ahead`}
      >
        {/* Top label */}
        <div
          className="flex items-center justify-between px-4 py-2"
          style={{ backgroundColor: meta.color + '22' }}
        >
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs" style={{ color: meta.color }}>
              {meta.icon}
            </span>
            <span
              className="font-bold text-xs tracking-[0.25em] uppercase"
              style={{ color: meta.color }}
            >
              ⚠ {meta.shortLabel} AHEAD
            </span>
          </div>
          <button
            onClick={onDismiss}
            className="font-mono text-xs p-1"
            style={{ color: meta.color + 'aa' }}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>

        {/* Distance */}
        <div className="px-4 py-4 flex items-center gap-4">
          <div>
            <p
              className="font-mono font-bold leading-none"
              style={{ color: meta.color, fontSize: '2.5rem' }}
            >
              {formatDistance(alert.distanceM)}
            </p>
            <p className="font-mono text-xs text-hud-text-dim tracking-widest mt-1">
              DISTANCE
            </p>
          </div>
          {alert.hazard.note && (
            <p className="text-hud-text-dim text-sm flex-1 leading-snug font-hud">
              {alert.hazard.note}
            </p>
          )}
        </div>

        {/* Progress bar */}
        <div className="h-0.5" style={{ backgroundColor: meta.color + '33' }}>
          <div
            className="h-full origin-left"
            style={{
              backgroundColor: meta.color,
              animation: `shrink ${AUTO_DISMISS_MS}ms linear forwards`,
            }}
          />
        </div>
      </div>

      <style>{`
        @keyframes shrink {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>
    </div>
  )
}
