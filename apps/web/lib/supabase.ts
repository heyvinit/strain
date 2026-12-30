import { createClient } from '@supabase/supabase-js'

// Browser / client components — respects Row Level Security
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// Server only — bypasses RLS, never expose to browser
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// ─── DB Types ─────────────────────────────────────────────────────────────────

export interface DbUser {
  id: string
  strava_id: number | null
  google_id: string | null
  username: string
  name: string | null
  avatar_url: string | null
  city: string | null
  country: string | null
  email: string | null
  email_pre_race: boolean
  email_post_race: boolean
  passport_theme: string | null
  club_name: string | null
  /** Added by 20261230000000_profile_page.sql; absent until that migration runs. */
  bio?: string | null
  links?: unknown
  created_at: string
}

export interface DbRunClub {
  id: string
  name: string
  city: string | null
  link: string | null
  slug: string
  created_by: string | null
  created_at: string
}

export interface DbRunClubMember {
  id: string
  club_id: string
  user_id: string
  role: 'admin' | 'member'
  status: 'pending' | 'approved'
  joined_at: string
}

export type SportType = 'running' | 'hyrox' | 'hybrid' | 'triathlon' | 'swimming' | 'ocr' | 'cycling' | 'other'

export interface DbRacePhoto {
  id: string
  race_id: string
  user_id: string
  photo_url: string
  is_thumbnail: boolean
  sort_order: number
  created_at: string
}

export interface DbUserRace {
  id: string
  user_id: string
  race_name: string
  race_date: string | null
  city: string | null
  country: string | null
  sport: SportType
  distance: string
  distance_meters: number | null
  net_time: string | null
  gun_time: string | null
  pace: string | null
  bib_number: string | null
  overall_position: string | null
  category_position: string | null
  category: string | null
  photo_url: string | null
  result_url: string | null
  timing_platform: string | null
  strava_activity_id: number | null
  status: 'upcoming' | 'completed'
  is_pb: boolean
  pre_race_email_sent: boolean
  post_race_email_sent: boolean
  created_at: string
}
