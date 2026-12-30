import type { SportType } from '../supabase'
import type { EventCategory, RaceEvent } from './index'

// RunSignup's open API: thousands of small races, mostly in the US, that would
// be out of date the day we copied them. So they are looked up as people type.

interface Listing {
  race: {
    race_id: number
    name: string
    next_date: string | null
    next_end_date: string | null
    url: string
    logo_url?: string | null
    is_draft_race?: string
    is_private_race?: string
    address?: { city?: string; country_code?: string }
    events?: { name: string; distance: string | null; event_type: string; start_time: string }[]
  }
}

/** "1/9/2027 09:00" → "2027-01-09" */
const isoDay = (us: string | null) => {
  const m = us?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : null
}

const sportOf = (type: string): SportType | null =>
  /tri|du?athlon|aqua/.test(type) ? 'triathlon' : /bike|cycl|gravel/.test(type) ? 'cycling' : /swim/.test(type) ? 'swimming'
    : /obstacle|mud/.test(type) ? 'ocr' : /run|trail|ultra|walk/.test(type) ? 'running' : null

function toCategory(distance: string | null): EventCategory | null {
  const m = distance?.match(/^([\d.]+)\s*(K|km|miles?|mi)\b/i)
  if (!m) return null
  const km = Number(m[1]) * (/^mi/i.test(m[2]) ? 1.60934 : 1)
  if (Math.abs(km - 42.195) < 0.3) return { label: 'Marathon', value: 'Marathon (42.2km)' }
  if (Math.abs(km - 21.1) < 0.2) return { label: 'Half marathon', value: 'Half Marathon (21.1km)' }
  if (Math.abs(km - 10) < 0.1) return { label: '10K', value: '10K' }
  if (Math.abs(km - 5) < 0.1) return { label: '5K', value: '5K' }
  if (!(km >= 1)) return null
  const text = /^mi/i.test(m[2]) ? `${Number(m[1])} mi` : `${Number(m[1])}K`
  return { label: text, value: text }
}

export function fromRunSignup({ race }: Listing): RaceEvent | null {
  if (race.is_draft_race === 'T' || race.is_private_race === 'T') return null
  const real = (race.events ?? []).filter(e => !/virtual|volunteer|kids/.test(e.event_type) && !/virtual|kids|volunteer/i.test(e.name))
  const date = isoDay(race.next_date)
  const sport = real.map(e => sportOf(e.event_type)).find(Boolean)
  if (!date || !sport) return null

  const categories = new Map<string, EventCategory>()
  // A triathlon's listed distance is only one of its legs
  if (sport !== 'triathlon') for (const e of real) {
    const c = toCategory(e.distance)
    if (c && !categories.has(c.value)) categories.set(c.value, c)
  }
  const end = isoDay(race.next_end_date)
  const code = race.address?.country_code
  return {
    id: `runsignup-${race.race_id}`, name: race.name.replace(/\s+/g, ' ').trim(), sport, city: race.address?.city ?? '',
    country: code ? new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? '' : '', url: race.url, date, categories: [...categories.values()],
    ...(end && end > date && { end }), ...(race.logo_url && { logo: race.logo_url }),
  }
}

export async function searchRunSignup(name: string): Promise<RaceEvent[]> {
  const query = new URLSearchParams({ format: 'json', name, start_date: 'today', events: 'T', results_per_page: '12', sort: 'date ASC' })
  const res = await fetch(`https://runsignup.com/Rest/races?${query}`, { signal: AbortSignal.timeout(8000), next: { revalidate: 3600 } })
  if (!res.ok) throw new Error(`RunSignup ${res.status}`)
  const { races = [] } = await res.json() as { races?: Listing[] }
  return races.map(fromRunSignup).filter(e => e !== null).slice(0, 8)
}
