import { unstable_cache } from 'next/cache'
import { raceLogo } from './events/logo'
import { personalBests, formatDate, formatTime, sortRaces } from './races'
import { supabaseAdmin } from './supabase'
import type { DbUser, DbUserRace } from './supabase'

export interface FeaturedAthlete {
  username: string
  name: string
  avatar: string | null
  bests: { label: string; time: string }[]
  raceCount: number
  logos: string[]
  next: { name: string; date: string } | null
}

type Row = Pick<DbUser, 'username' | 'name' | 'avatar_url'> & { user_races: DbUserRace[] }

function summarise(user: Row): FeaturedAthlete {
  const { upcoming } = sortRaces(user.user_races)
  const done = user.user_races.filter(r => r.status === 'completed')
  const bests = personalBests(user.user_races)
  // The two distances everyone compares, then whatever else they've raced
  const main = bests.filter(b => b.key === 'fm' || b.key === 'hm')
  const next = upcoming[0]
  return {
    username: user.username,
    name: user.name ?? user.username,
    // Google's address asks for a small photo by default
    avatar: user.avatar_url?.replace(/=s\d+-c$/, '=s192-c') ?? null,
    bests: [...main, ...bests.filter(b => !main.includes(b))].slice(0, 2)
      .map(b => ({ label: b.label, time: formatTime(b.race.net_time) })),
    raceCount: done.length,
    logos: [...new Set(done.map(raceLogo).filter(l => l !== undefined))].slice(0, 3),
    next: next ? { name: next.race_name, date: next.race_date ? formatDate(next.race_date) : '' } : null,
  }
}

const load = unstable_cache(async (usernames: string[]) => {
  const { data, error } = await supabaseAdmin
    .from('users').select('username, name, avatar_url, user_races(*)').in('username', usernames)
  // Thrown, so a failed load isn't kept for the next hour
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as unknown as Row[]
  return usernames.flatMap(u => rows.filter(r => r.username === u)).map(summarise)
}, ['featured-athletes'], { revalidate: 3600 })

/** Athletes shown on the landing page, from FEATURED_ATHLETES ("one,two"). Remove a name there to take someone off. */
export async function featuredAthletes(): Promise<FeaturedAthlete[]> {
  const usernames = (process.env.FEATURED_ATHLETES ?? '').split(',').map(s => s.trim()).filter(Boolean)
  if (!usernames.length) return []
  try {
    return (await load(usernames)).filter(a => a.raceCount > 0)
  } catch (err) {
    console.error('[featured athletes]', err)
    return []
  }
}
