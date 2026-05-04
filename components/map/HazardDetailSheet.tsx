'use client'

import { useState } from 'react'
import { voteOnHazard } from '@/lib/hazards/repository'
import { HAZARD_META } from '@/lib/hazards/constants'
import { formatDistance, formatTimeAgo } from '@/lib/utils'
import type { Hazard } from '@/lib/supabase/types'

interface HazardDetailSheetProps {
  hazard: Hazard
  distanceM?: number
  onClose: () => void
}

export function HazardDetailSheet({ hazard, distanceM, onClose }: HazardDetailSheetProps) {
  const [voting, setVoting] = useState(false)
  const [voted, setVoted] = useState<1 | -1 | null>(null)
  const meta = HAZARD_META[hazard.hazard_type]

  async function handleVote(v: 1 | -1) {
    if (voting || voted !== null) return
    setVoting(true)
    try {
      await voteOnHazard(hazard.id, v)
      setVoted(v)
    } catch {
      // user will retry
    } finally {
      setVoting(false)
    }
  }

  const expiresIn = Math.max(
    0,
    Math.round((new Date(hazard.expires_at).getTime() - Date.now()) / 60_000)
  )

  return (
    <div className="animate-slide-up fixed bottom-0 left-0 right-0 z-30 bg-hud-surface border-t border-hud-border rounded-t-xl p-5 shadow-2xl max-h-[80vh] overflow-y-auto">
      {/* Handle */}
      <div className="w-10 h-0.5 bg-hud-border rounded-full mx-auto mb-5" />

      {/* Header */}
      <div className="flex items-start gap-3 mb-4">
        <div
          className="w-1 self-stretch rounded-full flex-shrink-0"
          style={{ backgroundColor: meta.color }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs tracking-wider" style={{ color: meta.color }}>
              {meta.icon}
            </span>
            <h2
              className="font-bold text-lg tracking-[0.1em] uppercase"
              style={{ color: meta.color }}
            >
              {meta.shortLabel}
            </h2>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs text-hud-text-dim tracking-wide flex-wrap">
            <span>REPORTED {formatTimeAgo(hazard.created_at).toUpperCase()}</span>
            {hazard.confirm_count > 0 && (
              <>
                <span className="text-hud-border">·</span>
                <span className="text-hud-primary">
                  ✓ CONFIRMED BY {hazard.confirm_count} RIDER{hazard.confirm_count !== 1 ? 'S' : ''}
                </span>
              </>
            )}
          </div>
          {distanceM !== undefined && (
            <p className="font-mono text-hud-text-dim text-xs mt-1 tracking-widest">
              {Math.round(distanceM)}M AWAY · EXPIRES IN {expiresIn}M
            </p>
          )}
        </div>
        <button
          onClick={onClose}
          className="text-hud-text-muted hover:text-hud-text font-mono text-sm p-1 flex-shrink-0"
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      {/* Note */}
      {hazard.note && (
        <p className="text-hud-text-dim text-sm mb-4 bg-hud-card border border-hud-border rounded-lg p-3 font-hud leading-relaxed">
          {hazard.note}
        </p>
      )}

      {/* Vote buttons */}
      {voted === null ? (
        <div className="flex gap-3">
          <button
            onClick={() => handleVote(1)}
            disabled={voting}
            className="flex-1 py-3.5 rounded-lg font-bold text-sm tracking-[0.12em] uppercase transition-all active:scale-95 disabled:opacity-40"
            style={{ backgroundColor: meta.color, color: '#0D0C08' }}
          >
            STILL THERE 👍
          </button>
          <button
            onClick={() => handleVote(-1)}
            disabled={voting}
            className="flex-1 py-3.5 rounded-lg font-bold text-sm tracking-[0.12em] uppercase transition-all active:scale-95 disabled:opacity-40 bg-hud-card border border-hud-border text-hud-text-dim hover:text-hud-text"
          >
            GONE / NOT VISIBLE
          </button>
        </div>
      ) : (
        <div className="text-center py-3 font-mono text-xs tracking-widest text-hud-text-dim uppercase">
          {voted === 1 ? '✓ CONFIRMED — THANKS RIDER' : '✓ CLEARED — THANKS FOR THE UPDATE'}
        </div>
      )}
    </div>
  )
}
