import { createClient } from '@/lib/supabase/client'
import type { Hazard, HazardType } from '@/lib/supabase/types'

export interface CreateHazardInput {
  hazardType: HazardType
  lat: number
  lng: number
  note?: string
}

export async function fetchNearbyHazards(
  lat: number,
  lng: number,
  radiusM: number
): Promise<Hazard[]> {
  const supabase = createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('hazards_nearby', {
    p_lat: lat,
    p_lng: lng,
    p_radius_m: radiusM,
  })
  if (error) throw new Error(`Failed to fetch hazards: ${error.message}`)
  return (data as Hazard[]) ?? []
}

export async function createHazard(input: CreateHazardInput): Promise<Hazard> {
  const supabase = createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) throw new Error('Not authenticated')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('hazards')
    .insert({
      reporter_id: user.id,
      hazard_type: input.hazardType,
      lat: input.lat,
      lng: input.lng,
      note: input.note ?? null,
    })
    .select()
    .single()

  if (error) throw new Error(`Failed to create hazard: ${error.message}`)
  return data as Hazard
}

export async function voteOnHazard(
  hazardId: string,
  vote: 1 | -1
): Promise<void> {
  const supabase = createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).rpc('vote_on_hazard', {
    p_hazard_id: hazardId,
    p_vote: vote,
  })
  if (error) throw new Error(`Failed to vote: ${error.message}`)
}

export async function deleteHazard(hazardId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from('hazards').delete().eq('id', hazardId)
  if (error) throw new Error(`Failed to delete hazard: ${error.message}`)
}

/** Merge two arrays of hazards by id, with `incoming` taking precedence. */
export function mergeHazards(existing: Hazard[], incoming: Hazard[]): Hazard[] {
  const map = new Map(existing.map((h) => [h.id, h]))
  for (const h of incoming) map.set(h.id, h)
  return Array.from(map.values()).filter((h) => h.is_active)
}
