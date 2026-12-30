import { supabaseAdmin } from './supabase'

/** The accounts of the person who runs Myrace. Nobody else can open the stats screen. */
const OWNERS = new Set(['201e8e75-cd4a-4824-9e9f-9ec5e6502d9a', '97e3a149-fd4a-4b92-9777-7b6c324988e7'])
export const isOwner = (userId: string | undefined) => !!userId && OWNERS.has(userId)

const DAY = 86_400_000
const DAYS = 14
const ZONE = 'Asia/Kolkata'
/** The calendar day in India, as YYYY-MM-DD. */
const dayOf = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: ZONE })

export interface NewUser {
  username: string
  name: string | null
  avatar: string | null
  joined: string
  races: number
}

export interface Stats {
  users: number
  today: number
  week: number
  withRace: number
  races: number
  days: { day: string; label: string; count: number }[]
  latest: NewUser[]
}

const joinedText = (date: Date, now: Date) => {
  const time = date.toLocaleTimeString('en-IN', { timeZone: ZONE, hour: 'numeric', minute: '2-digit' })
  if (dayOf(date) === dayOf(now)) return `Today, ${time}`
  if (dayOf(date) === dayOf(new Date(now.getTime() - DAY))) return `Yesterday, ${time}`
  const year = dayOf(date).slice(0, 4) === dayOf(now).slice(0, 4) ? undefined : 'numeric' as const
  return date.toLocaleDateString('en-GB', { timeZone: ZONE, day: 'numeric', month: 'short', year })
}

export async function getStats(now = new Date()): Promise<Stats> {
  const count = { count: 'exact', head: true } as const
  const since = new Date(now.getTime() - DAYS * DAY).toISOString()
  const [users, withRace, races, recent, latest] = await Promise.all([
    supabaseAdmin.from('users').select('id', count),
    supabaseAdmin.from('users').select('id, user_races!inner(id)', count),
    supabaseAdmin.from('user_races').select('id', count),
    supabaseAdmin.from('users').select('created_at').gte('created_at', since).order('created_at', { ascending: false }),
    supabaseAdmin.from('users').select('username, name, avatar_url, created_at, user_races(count)').order('created_at', { ascending: false }).limit(30),
  ])
  const failed = [users, withRace, races, recent, latest].find(r => r.error)
  // An outage must not look like nobody signed up.
  if (failed) throw new Error(`Could not load the stats: ${failed.error?.message}`)

  const perDay = new Map<string, number>()
  for (const u of recent.data ?? []) {
    const day = dayOf(new Date(u.created_at))
    perDay.set(day, (perDay.get(day) ?? 0) + 1)
  }
  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = new Date(now.getTime() - (DAYS - 1 - i) * DAY)
    return {
      day: dayOf(date),
      label: date.toLocaleDateString('en-GB', { timeZone: ZONE, day: 'numeric', month: 'short' }),
      count: perDay.get(dayOf(date)) ?? 0,
    }
  })

  return {
    users: users.count ?? 0,
    today: days[DAYS - 1].count,
    week: days.slice(-7).reduce((sum, d) => sum + d.count, 0),
    withRace: withRace.count ?? 0,
    races: races.count ?? 0,
    days,
    latest: (latest.data ?? []).map(u => ({
      username: u.username,
      name: u.name,
      avatar: u.avatar_url,
      joined: joinedText(new Date(u.created_at), now),
      races: (u.user_races as unknown as { count: number }[])[0]?.count ?? 0,
    })),
  }
}
