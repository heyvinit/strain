import type { DbUserRace, SportType } from '../supabase'
import { daysUntil } from '../races'
import races from './races.json'
import { indexEvent, match, words } from './search'

// Official races people can add by name. Dates come from each organiser's own
// site or announcement; a null date means the organiser hasn't published one.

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
}

export const EVENTS = races as RaceEvent[]
const SUGGESTED = ['tata-mumbai-marathon', 'new-delhi-marathon', 'hyrox-bengaluru', 'tcs-world-10k', 'ladakh-marathon', 'berlin-marathon']

const nameKey = (s: string) => words(s).filter(w => !/^20\d\d$/.test(w)).join(' ')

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
    .sort((a, b) => b.score - a.score || (a.event.date ?? '9999').localeCompare(b.event.date ?? '9999'))
    .slice(0, limit)
    .map(r => r.event)
  return { events, total: hits.length, guess }
}

export function suggestedEvents(now = new Date()): RaceEvent[] {
  return SUGGESTED.flatMap(id => EVENTS.filter(e => e.id === id)).map(e => current(e, now)).filter(e => e.date).slice(0, 4)
}

const SHARED_SITES = /(^|\.)(hyrox\.com|ironman\.com|oceanmanswim\.com|devilscircuit\.com|theyoddharace\.com)$/

/** The race a pasted link belongs to, if it is one we know. */
export function eventByUrl(raw: string, now = new Date()): RaceEvent | null {
  const site = (s: string) => {
    try {
      const url = new URL(/^https?:/i.test(s) ? s : `https://${s}`)
      const host = url.hostname.replace(/^www\./, '')
      return SHARED_SITES.test(host) ? host + url.pathname.replace(/\/$/, '') : host
    } catch { return null }
  }
  const wanted = site(raw)
  const found = wanted && EVENTS.find(e => site(e.url) === wanted)
  return found ? current(found, now) : null
}

const LOGOS = new Map(EVENTS.map(e => [nameKey(e.name), e.logo]))

/** The race's own logo, matched by name so races typed by hand get one too. */
export function raceLogo(race: Pick<DbUserRace, 'race_name' | 'sport'>): string | undefined {
  return LOGOS.get(nameKey(race.race_name)) 
    ?? (race.sport === 'hyrox' ? '/events/hyrox.webp' : /\byoddha race\b/i.test(race.race_name) ? '/events/yoddha.webp' : /\bocean\s?man\b/i.test(race.race_name) ? '/events/oceanman.webp' : /\bdevil'?s circuit\b/i.test(race.race_name) ? '/events/devils-circuit.webp' : undefined)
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
