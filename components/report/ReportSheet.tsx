'use client'

import { useState } from 'react'
import { createHazard } from '@/lib/hazards/repository'
import { HAZARD_META, HAZARD_TYPES } from '@/lib/hazards/constants'
import type { HazardType } from '@/lib/supabase/types'

interface ReportSheetProps {
  lat: number
  lng: number
  onSuccess: () => void
  onCancel: () => void
}

export function ReportSheet({ lat, lng, onSuccess, onCancel }: ReportSheetProps) {
  const [selected, setSelected] = useState<HazardType | null>(null)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!selected) return
    setSubmitting(true)
    setError(null)
    try {
      await createHazard({ hazardType: selected, lat, lng, note: note.trim() || undefined })
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report')
    } finally {
      setSubmitting(false)
    }
  }

  const selectedMeta = selected ? HAZARD_META[selected] : null

  return (
    <div className="animate-slide-up fixed bottom-0 left-0 right-0 z-30 bg-hud-surface border-t border-hud-border rounded-t-xl p-5 shadow-2xl max-h-[85vh] overflow-y-auto">
      {/* Handle */}
      <div className="w-10 h-0.5 bg-hud-border rounded-full mx-auto mb-5" />

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-bold text-base tracking-[0.2em] uppercase text-hud-text">
            Intel Reporting
          </h2>
          <p className="font-mono text-xs text-hud-text-dim tracking-wider mt-0.5">
            SELECT INCIDENT TYPE
          </p>
        </div>
        <button
          onClick={onCancel}
          className="text-hud-text-muted hover:text-hud-text font-mono text-sm p-2"
          aria-label="Cancel"
        >
          ✕
        </button>
      </div>

      {/* Category grid */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {HAZARD_TYPES.map((type) => {
          const meta = HAZARD_META[type]
          const isActive = selected === type
          return (
            <button
              key={type}
              onClick={() => setSelected(type)}
              className="flex flex-col items-center gap-2 p-4 rounded-lg border transition-all active:scale-95 min-h-[80px]"
              style={{
                backgroundColor: isActive ? meta.color + '22' : '#211C14',
                borderColor: isActive ? meta.color : '#2E2418',
              }}
            >
              <span
                className="text-2xl font-mono"
                style={{ color: isActive ? meta.color : '#807360' }}
              >
                {meta.icon}
              </span>
              <span
                className="text-xs font-bold tracking-[0.12em] uppercase text-center leading-tight"
                style={{ color: isActive ? meta.color : '#9A8878' }}
              >
                {meta.shortLabel}
              </span>
            </button>
          )
        })}
      </div>

      {/* Note */}
      <div className="mb-5">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 200))}
          placeholder="Optional: describe the situation..."
          rows={2}
          className="w-full bg-hud-card text-hud-text placeholder-hud-text-muted rounded-lg p-3 text-sm border border-hud-border focus:border-hud-primary/50 outline-none resize-none font-hud"
        />
        <p className="text-hud-text-muted font-mono text-xs text-right mt-1">
          {note.length}/200
        </p>
      </div>

      {error && (
        <p className="text-hud-secondary text-xs mb-3 bg-hud-secondary/10 border border-hud-secondary/30 rounded-lg p-3 font-mono tracking-wide">
          {error}
        </p>
      )}

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={!selected || submitting}
        className="w-full py-4 rounded-lg font-bold text-sm tracking-[0.15em] uppercase transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        style={{
          backgroundColor: selectedMeta?.color ?? '#FF7700',
          color: '#0D0C08',
        }}
      >
        <span>◎</span>
        {submitting
          ? 'BROADCASTING…'
          : selected
          ? `REPORT ${HAZARD_META[selected].shortLabel} HERE`
          : 'SELECT TYPE FIRST'}
      </button>
    </div>
  )
}
