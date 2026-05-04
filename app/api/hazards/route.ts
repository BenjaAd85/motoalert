import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { HazardType } from '@/lib/supabase/types'

const ALLOWED_TYPES: HazardType[] = [
  'police_check',
  'radar_trap',
  'speed_camera',
  'accident',
  'road_block',
]

const MAX_REPORTS_PER_10MIN = 5

export async function POST(req: NextRequest) {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { hazard_type, lat, lng, note } = body as Record<string, unknown>

  // Validate inputs
  if (!ALLOWED_TYPES.includes(hazard_type as HazardType)) {
    return NextResponse.json({ error: 'Invalid hazard_type' }, { status: 400 })
  }
  if (typeof lat !== 'number' || lat < -90 || lat > 90) {
    return NextResponse.json({ error: 'Invalid lat' }, { status: 400 })
  }
  if (typeof lng !== 'number' || lng < -180 || lng > 180) {
    return NextResponse.json({ error: 'Invalid lng' }, { status: 400 })
  }
  if (note !== undefined && (typeof note !== 'string' || note.length > 200)) {
    return NextResponse.json({ error: 'Note too long' }, { status: 400 })
  }

  // Rate limit: max 5 reports per 10 minutes per user
  const { count } = await supabase
    .from('hazards')
    .select('id', { count: 'exact', head: true })
    .eq('reporter_id', user.id)
    .gte('created_at', new Date(Date.now() - 10 * 60_000).toISOString())

  if ((count ?? 0) >= MAX_REPORTS_PER_10MIN) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Wait a few minutes before reporting again.' },
      { status: 429 }
    )
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('hazards')
    .insert({
      reporter_id: user.id,
      hazard_type: hazard_type as HazardType,
      lat,
      lng,
      note: (note as string | undefined) ?? null,
    })
    .select()
    .single()

  if (error) {
    console.error('[POST /api/hazards] insert failed:', error.message)
    return NextResponse.json({ error: 'Failed to create report. Please try again.' }, { status: 500 })
  }

  return NextResponse.json({ data }, { status: 201 })
}
