export type HazardType =
  | 'police_check'
  | 'radar_trap'
  | 'speed_camera'
  | 'accident'
  | 'road_block'

export interface Hazard {
  id: string
  reporter_id: string
  hazard_type: HazardType
  location: unknown
  lat: number
  lng: number
  note: string | null
  confirm_count: number
  dismiss_count: number
  is_active: boolean
  geohash5: string | null
  created_at: string
  expires_at: string
}

export interface Profile {
  id: string
  display_name: string | null
  report_count: number
  created_at: string
}

export interface HazardVote {
  hazard_id: string
  user_id: string
  vote: -1 | 1
  created_at: string
}

export type HazardInsert = {
  reporter_id: string
  hazard_type: HazardType
  lat: number
  lng: number
  note?: string | null
}

export type Database = {
  public: {
    Tables: {
      hazards: {
        Row: Hazard
        Insert: HazardInsert
        Update: Partial<Hazard>
        Relationships: []
      }
      profiles: {
        Row: Profile
        Insert: { id: string; display_name?: string | null }
        Update: Partial<Profile>
        Relationships: []
      }
      hazard_votes: {
        Row: HazardVote
        Insert: { hazard_id: string; user_id: string; vote: -1 | 1 }
        Update: Partial<HazardVote>
        Relationships: []
      }
    }
    // Index signatures required for Database['public'] to extend GenericSchema
    Views: { [key: string]: never }
    Functions: {
      hazards_nearby: {
        Args: { p_lat: number; p_lng: number; p_radius_m?: number }
        Returns: Hazard[]
      }
      vote_on_hazard: {
        Args: { p_hazard_id: string; p_vote: number }
        Returns: undefined
      }
      [key: string]: { Args: Record<string, unknown>; Returns: unknown }
    }
    Enums: { [key: string]: never }
    CompositeTypes: { [key: string]: never }
  }
}
