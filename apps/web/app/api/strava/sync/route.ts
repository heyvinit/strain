import { type NextRequest, NextResponse } from 'next/server'

import { resolveMobileUser } from '@/lib/mobile-auth'
import { supabaseAdmin } from '@/lib/supabase'

interface StravaActivity {
  id: number
  name: string
  start_date: string
  distance: number
  moving_time: number
  elapsed_time: number
  type: string
  sport_type?: string
  workout_type?: number | null
  location_city?: string | null
  location_country?: string | null
}

const REFRESH_THRESHOLD_SECS = 5 * 60

// Pull race activities (workout_type === 1) from Strava and upsert them into
// user_races. Refreshes the stored access token if it's expired or close to.
export async function POST(req: NextRequest) {
  const user = await resolveMobileUser(req)
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { data: conn } = await supabaseAdmin
    .from('provider_connections')
    .select('*')
    .eq('user_id', user.id)
    .eq('provider', 'strava')
    .maybeSingle()

  if (!conn) return NextResponse.json({ error: 'Strava not connected' }, { status: 400 })

  let accessToken = conn.access_token as string
  const expiresAt = conn.expires_at ? new Date(conn.expires_at).getTime() / 1000 : 0
  if (expiresAt - Date.now() / 1000 < REFRESH_THRESHOLD_SECS && conn.refresh_token) {
    const refreshed = await refreshStravaToken(conn.refresh_token as string)
    if (refreshed) {
      accessToken = refreshed.access_token
      await supabaseAdmin
        .from('provider_connections')
        .update({
          access_token: refreshed.access_token,
          refresh_token: refreshed.refresh_token,
          expires_at: new Date(refreshed.expires_at * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', conn.id)
    }
  }

  const activitiesRes = await fetch(
    'https://www.strava.com/api/v3/athlete/activities?per_page=200',
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  if (!activitiesRes.ok) {
    const text = await activitiesRes.text()
    return NextResponse.json(
      { error: 'Strava activities fetch failed', detail: text },
      { status: 502 },
    )
  }
  const activities = (await activitiesRes.json()) as StravaActivity[]

  const races = activities.filter((a) => a.workout_type === 1)

  const { data: existing } = await supabaseAdmin
    .from('user_races')
    .select('strava_activity_id')
    .eq('user_id', user.id)
    .not('strava_activity_id', 'is', null)

  const alreadyImported = new Set<number>(
    (existing ?? []).map((r) => Number(r.strava_activity_id)).filter(Boolean),
  )

  const toInsert = races
    .filter((a) => !alreadyImported.has(a.id))
    .map((a) => ({
      user_id: user.id,
      race_name: a.name,
      race_date: a.start_date.slice(0, 10),
      city: a.location_city,
      country: a.location_country,
      sport: mapSport(a.sport_type ?? a.type),
      distance: formatDistance(a.distance, a.sport_type ?? a.type),
      distance_meters: Math.round(a.distance),
      net_time: formatDuration(a.moving_time),
      gun_time: formatDuration(a.elapsed_time),
      strava_activity_id: a.id,
      status: 'completed' as const,
    }))

  let imported = 0
  if (toInsert.length > 0) {
    const { error, count } = await supabaseAdmin
      .from('user_races')
      .insert(toInsert, { count: 'exact' })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    imported = count ?? toInsert.length
  }

  return NextResponse.json({
    imported,
    skipped: races.length - toInsert.length,
    total: races.length,
  })
}

interface StravaRefreshResponse {
  access_token: string
  refresh_token: string
  expires_at: number
}

async function refreshStravaToken(refreshToken: string): Promise<StravaRefreshResponse | null> {
  const clientId = process.env.STRAVA_CLIENT_ID
  const clientSecret = process.env.STRAVA_CLIENT_SECRET
  if (!clientId || !clientSecret) return null

  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  })
  if (!res.ok) return null
  return (await res.json()) as StravaRefreshResponse
}

function mapSport(stravaType: string): 'running' | 'cycling' | 'triathlon' | 'other' {
  const t = stravaType.toLowerCase()
  if (t.includes('run')) return 'running'
  if (t.includes('ride') || t.includes('cycle')) return 'cycling'
  if (t.includes('swim') || t.includes('triathlon')) return 'triathlon'
  return 'other'
}

function formatDistance(meters: number, sportType: string): string {
  const t = sportType.toLowerCase()
  if (t.includes('swim')) {
    return `${Math.round(meters)}m`
  }
  const km = meters / 1000
  if (km >= 10) return `${Math.round(km)}K`
  return `${km.toFixed(1)}K`
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}
