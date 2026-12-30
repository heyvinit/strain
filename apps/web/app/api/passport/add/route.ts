import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { auth } from '@/auth'
import { supabaseAdmin } from '@/lib/supabase'
import { recalcPBs } from '@/lib/pb'

// Maps distance string to meters for sorting
function toMeters(distance: string): number {
  const lower = distance.toLowerCase()
  if (lower.includes('half') && !lower.includes('iron')) return 21100
  if (/\bmarathon\b/.test(lower) && !lower.includes('ultra')) return 42200
  const m = lower.match(/(\d+(?:\.\d+)?)\s*(km?|mi(?:les?)?)\b/)
  if (m) return Math.round(Number(m[1]) * (m[2].startsWith('mi') ? 1609.34 : 1000))
  return 0
}

// Parse "January 15, 2025" or "2025-01-15" into ISO date string
function parseDate(raw: string): string | null {
  if (!raw) return null
  try {
    const d = new Date(raw)
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]
  } catch { /* */ }
  return null
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 })
  }

  const body = await req.json()
  const {
    raceName, raceDate, runnerName, bibNumber, distance,
    netTime, gunTime, pace, overallPosition, categoryPosition,
    category, platform, result_url, status, sport, country,
    stravaActivityId,
  } = body

  if (!raceName || !distance) {
    return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 })
  }

  const { data: race, error: insertError } = await supabaseAdmin
    .from('user_races')
    .insert({
      user_id: session.user.userId,
      race_name: raceName,
      race_date: parseDate(raceDate),
      distance,
      distance_meters: toMeters(distance),
      net_time: netTime || null,
      gun_time: gunTime || null,
      pace: pace || null,
      bib_number: bibNumber || null,
      overall_position: overallPosition || null,
      category_position: categoryPosition || null,
      category: category || null,
      timing_platform: platform || null,
      sport: ['running','hyrox','triathlon','ocr','cycling','other'].includes(sport) ? sport : 'running',
      result_url: result_url || null,
      country: country || null,
      strava_activity_id: stravaActivityId || null,
      status: status === 'upcoming' ? 'upcoming' : 'completed',
    })
    .select()
    .single()

  if (insertError) {
    console.error('[passport/add error]', insertError)
    return NextResponse.json({ success: false, error: insertError.message ?? 'Failed to save race' }, { status: 500 })
  }

  await recalcPBs(session.user.userId)
  revalidatePath('/dashboard')

  return NextResponse.json({ success: true, race })
}
