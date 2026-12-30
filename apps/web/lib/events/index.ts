import type { SportType } from '../supabase'
import { daysUntil } from '../races'
import races from './races.json'
import more from './more.json'
import { indexEvent, match, plain } from './search'

// Official races people can add by name. Dates come from each organiser's own
// site or announcement; a null date means the organiser hasn't published one.
// Pages that only show a race's logo should import ./logo, which is far smaller.

export interface EventCategory {
  label: string
  /** What is saved as the race distance. */
  value: string
  /** Set when this category runs on its own day. */
  date?: string
}

export interface RaceEvent {
  id: string
  name: string
  sport: SportType
  city: string
  country: string
  url: string
  logo?: string
  date: string | null
  /** Last day, for events that run over several days. */
  end?: string
  categories: EventCategory[]
  aliases?: string
  /** Only one calendar gives this date, so people are asked to check it. */
  unconfirmed?: boolean
}

/** One line of more.json; 0 stands for the usual value, and trailing ones are left off. */
type Row = [id: string | 0, name: string, city: string, country?: string | 0, sport?: SportType | 0, date?: string | 0, end?: string | 0,
  distances?: string | 0, url?: string | 0, logo?: string | 0, aliases?: string | 0, unconfirmed?: 0 | 1]

const slug = (s: string) => plain(s).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** "42" is a marathon, "15" is 15K, and "Name=value@day" spells out the rest. */
function category(text: string, sport: SportType): EventCategory {
  const [label, rest] = text.split('=')
  if (rest) {
    const [value, date] = rest.split('@')
    return { label, value, ...(date && { date }) }
  }
  if (sport === 'running' && text === '42') return { label: 'Marathon', value: 'Marathon (42.2km)' }
  if (sport === 'running' && text === '21') return { label: 'Half marathon', value: 'Half Marathon (21.1km)' }
  return { label: `${text}K`, value: `${text}K` }
}

function fromRow([id, name, city, country, sport, date, end, distances, url, logo, aliases, unconfirmed]: Row): RaceEvent {
  const kind = sport || 'running'
  return {
    id: id || slug(name), name, city, country: country || 'India', sport: kind, url: url || '', date: date || null,
    categories: distances ? distances.split('|').map(d => category(d, kind)) : [],
    ...(end && { end }), ...(logo && { logo }), ...(aliases && { aliases }), ...(unconfirmed && { unconfirmed: true }),
  }
}

export const EVENTS: RaceEvent[] = [...races as RaceEvent[], ...(more as Row[]).map(fromRow)]
/** The best-known races, which come first when several match equally well. */
const MAJOR = new Set((races as RaceEvent[]).map(e => e.id))
const SUGGESTED = ['tata-mumbai-marathon', 'new-delhi-marathon', 'hyrox-bengaluru', 'tcs-world-10k', 'ladakh-marathon', 'berlin-marathon']

/** An edition that has been run has no known date until the next one is published. */
function current(event: RaceEvent, now: Date): RaceEvent {
  if (!event.date || (daysUntil(event.end ?? event.date, now) ?? 0) >= 0) return event
  return { ...event, date: null, end: undefined, categories: event.categories.map(({ label, value }) => ({ label, value })) }
}

const INDEX = EVENTS.map(indexEvent)

/** `guess` is true when nothing matched as typed and these are the closest spellings. */
export function searchEvents(query: string, limit = 6, now = new Date()): { events: RaceEvent[]; total: number; guess: boolean } {
  const { hits, guess } = match(INDEX, query)
  const events = hits
    .map(({ event, score }) => ({ event: current(event, now), score }))
    .sort((a, b) => b.score - a.score || Number(MAJOR.has(b.event.id)) - Number(MAJOR.has(a.event.id)) || (a.event.date ?? '9999').localeCompare(b.event.date ?? '9999'))
    .slice(0, limit)
    .map(r => r.event)
  return { events, total: hits.length, guess }
}

export function suggestedEvents(now = new Date()): RaceEvent[] {
  return SUGGESTED.flatMap(id => EVENTS.filter(e => e.id === id)).map(e => current(e, now)).filter(e => e.date).slice(0, 4)
}

const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }

/** Organisers and sign-up sites behind several races, where the address alone doesn't say which. */
const SHARED_SITES = new Set(['runsignup.com'])
const seen = new Set<string>()
for (const { url } of EVENTS) {
  const host = hostOf(url)
  if (seen.has(host)) SHARED_SITES.add(host)
  seen.add(host)
}

/** The race a pasted link belongs to, if it is one we know. */
export function eventByUrl(raw: string, now = new Date()): RaceEvent | null {
  const site = (s: string) => {
    try {
      const url = new URL(/^https?:/i.test(s) ? s : `https://${s}`)
      const host = url.hostname.replace(/^www\./, '')
      const path = url.pathname.replace(/\/$/, '')
      // The front page of a shared site isn't any one race
      return SHARED_SITES.has(host) ? path && host + path : host
    } catch { return null }
  }
  const wanted = site(raw)
  const found = wanted && EVENTS.find(e => site(e.url) === wanted)
  return found ? current(found, now) : null
}

/** Every day of a multi-day event, so people can pick the one they race on. */
export function eventDays(event: Pick<RaceEvent, 'date' | 'end'>): string[] {
  if (!event.date || !event.end) return []
  const days: string[] = []
  for (let t = Date.parse(event.date); t <= Date.parse(event.end) && days.length < 14; t += 86_400_000) {
    days.push(new Date(t).toISOString().slice(0, 10))
  }
  return days
}
