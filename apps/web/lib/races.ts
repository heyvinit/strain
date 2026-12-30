import type { DbUserRace, SportType } from './supabase'

// One place for reading a race: distance names, times, PBs, dates and artwork.

export type DistanceKey = 'fm' | 'hm' | '10k' | '5k' | 'other'

/** Buckets a free-text running distance ("42.2K", "Half Marathon (21.1km)", "10K"). */
export function distanceKey(distance: string): DistanceKey {
  const d = distance.toLowerCase().trim()
  if (/ultra|relay/.test(d)) return 'other'
  if (d.includes('half')) return 'hm'
  if (d.includes('marathon')) return 'fm'

  const match = d.match(/^(\d+(?:\.\d+)?)\s*(km?|mi(?:les?)?)?\b/)
  if (!match) return 'other'
  const km = Number(match[1]) * (match[2]?.startsWith('mi') ? 1.60934 : 1)
  const near = (target: number, by: number) => Math.abs(km - target) <= by
  if (near(42.2, 0.3)) return 'fm'
  if (near(21.1, 0.2)) return 'hm'
  if (near(10, 0.1)) return '10k'
  if (near(5, 0.1)) return '5k'
  return 'other'
}

const DISTANCE_LABELS: Record<Exclude<DistanceKey, 'other'>, string> = {
  fm: 'Marathon', hm: 'Half marathon', '10k': '10K', '5k': '5K',
}

/** Any other measured distance: "50 KM", "Ultra 50K", "50 mi". Needs a unit, so "3 Hr" isn't one. */
function measuredDistance(distance: string): { km: number; label: string } | null {
  const m = distance.match(/(\d+(?:\.\d+)?)\s*(km|k|miles?|mi)\b/i)
  if (!m || Number(m[1]) <= 0) return null
  const n = Number(m[1])
  return /^mi/i.test(m[2]) ? { km: n * 1.60934, label: `${n} mi` } : { km: n, label: `${n}K` }
}

/** Distance in metres for sorting; 0 when the text doesn't say. */
export function distanceMeters(distance: string): number {
  const d = distance.toLowerCase()
  if (/relay/.test(d)) return 0
  if (d.includes('half') && !d.includes('iron')) return 21100
  if (/\bmarathon\b/.test(d) && !d.includes('ultra')) return 42200
  const m = d.match(/(\d+(?:\.\d+)?)\s*(km?|mi(?:les?)?)\b/)
  return m ? Math.round(Number(m[1]) * (m[2].startsWith('mi') ? 1609.34 : 1000)) : 0
}

export const SPORT_LABELS: Record<SportType, string> = {
  running: 'Running', hyrox: 'Hyrox', hybrid: 'Hybrid race', triathlon: 'Triathlon', swimming: 'Swimming', ocr: 'OCR', cycling: 'Cycling', other: 'Other',
}

export function distanceLabel(race: Pick<DbUserRace, 'sport' | 'distance'>): string {
  if (!race.sport || race.sport === 'running') {
    const key = distanceKey(race.distance)
    return key === 'other' ? measuredDistance(race.distance)?.label ?? race.distance : DISTANCE_LABELS[key]
  }
  if (race.sport === 'hyrox') return `Hyrox ${race.distance}`
  if (race.sport === 'triathlon') return triathlonFormat(race.distance) ?? race.distance
  return race.distance
}

function triathlonFormat(distance: string): string | null {
  const d = distance.toLowerCase()
  if (d.includes('70.3') || d.includes('half')) return 'Ironman 70.3'
  if (d.includes('full') || d.includes('140.6')) return 'Full Ironman'
  if (d.includes('olympic')) return 'Olympic tri'
  if (d.includes('sprint')) return 'Sprint tri'
  return null
}

// ─── Time ─────────────────────────────────────────────────────────────────────

export function timeToSecs(time: string | null): number {
  if (!time) return Infinity
  const parts = time.split(':').map(Number)
  if (parts.some(Number.isNaN)) return Infinity
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  if (parts.length === 2) return parts[0] * 60 + parts[1]
  return Infinity
}

/** "03:45:10" → "3:45:10", "00:42:10" → "42:10". */
export function formatTime(time: string | null): string {
  if (!time) return ''
  return time.replace(/^0+:(?=\d{2}:\d{2}$)/, '').replace(/^0(\d):/, '$1:')
}

// ─── Personal bests ───────────────────────────────────────────────────────────

export interface PersonalBest {
  key: string
  label: string
  race: DbUserRace
}

const RUN_KM: Record<Exclude<DistanceKey, 'other'>, number> = { fm: 42.2, hm: 21.1, '10k': 10, '5k': 5 }
const PB_ORDER = ['hyrox', 'tri:Full Ironman', 'tri:Ironman 70.3', 'tri:Olympic tri', 'tri:Sprint tri']

/** Runs first, longest to shortest, then Hyrox and triathlon, then swims. */
function pbRank(key: string): number {
  if (key.startsWith('run:')) return -Number(key.slice(4))
  if (key.startsWith('swim:')) return 1000 - Number(key.slice(5))
  return key in RUN_KM ? -RUN_KM[key as keyof typeof RUN_KM] : 1 + PB_ORDER.indexOf(key)
}

function pbKey(race: DbUserRace): { key: string; label: string } | null {
  if (!race.sport || race.sport === 'running') {
    const key = distanceKey(race.distance)
    if (key !== 'other') return { key, label: DISTANCE_LABELS[key] }
    const run = measuredDistance(race.distance)
    return run && { key: `run:${run.km.toFixed(1)}`, label: run.label }
  }
  if (race.sport === 'hyrox') return { key: 'hyrox', label: 'Hyrox' }
  if (race.sport === 'swimming') {
    const swim = /fins|relay/i.test(race.distance) ? null : measuredDistance(race.distance)
    return swim && { key: `swim:${swim.km.toFixed(1)}`, label: `${swim.label} swim` }
  }
  if (race.sport === 'triathlon') {
    const format = triathlonFormat(race.distance)
    return format ? { key: `tri:${format}`, label: format } : null
  }
  return null
}

export function personalBests(races: DbUserRace[]): PersonalBest[] {
  const best = new Map<string, PersonalBest>()
  for (const race of races) {
    if (race.status !== 'completed' || timeToSecs(race.net_time) === Infinity) continue
    const slot = pbKey(race)
    if (!slot) continue
    const current = best.get(slot.key)
    if (!current || timeToSecs(race.net_time) < timeToSecs(current.race.net_time)) {
      best.set(slot.key, { ...slot, race })
    }
  }
  return [...best.values()].sort((a, b) => pbRank(a.key) - pbRank(b.key))
}

// ─── Dates ────────────────────────────────────────────────────────────────────

export function formatDate(date: string | null, style: 'short' | 'long' = 'short'): string {
  if (!date) return ''
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    ...(style === 'long'
      ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
      : { day: 'numeric', month: 'short' }),
  })
}

/** Whole days from today to the race; negative once it has passed. */
export function daysUntil(date: string | null, now = new Date()): number | null {
  if (!date) return null
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((Date.parse(`${date}T00:00:00Z`) - today) / 86_400_000)
}

export interface SortedRaces {
  /** Soonest first. A race with no date yet goes last. */
  upcoming: DbUserRace[]
  /** Still marked upcoming but the date has gone: waiting for a result. */
  awaitingResult: DbUserRace[]
  /** Newest first. */
  completed: DbUserRace[]
}

export function sortRaces(races: DbUserRace[], now = new Date()): SortedRaces {
  const passed = (r: DbUserRace) => (daysUntil(r.race_date, now) ?? 0) < 0
  const open = races.filter(r => r.status === 'upcoming')
  return {
    upcoming: open.filter(r => !passed(r)).sort((a, b) => (a.race_date ?? '9999').localeCompare(b.race_date ?? '9999')),
    awaitingResult: open.filter(passed),
    completed: races.filter(r => r.status === 'completed').sort((a, b) => (b.race_date ?? '').localeCompare(a.race_date ?? '')),
  }
}

// ─── Artwork ──────────────────────────────────────────────────────────────────

const numbered = (sport: string, numbers: number[]) => numbers.map(n => `/race-fallbacks/${sport}/${n}.jpg`)
const FALLBACKS: Partial<Record<SportType, string[]>> = {
  running: numbered('running', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
  hyrox: numbered('hyrox', [1, 2, 3, 4, 5, 6]),
  // The gym photos without Hyrox's own signs in them
  hybrid: numbered('hyrox', [3, 4, 5]),
  cycling: numbered('cycling', [1, 2, 3, 4, 5, 6]),
  triathlon: numbered('triathlon', [1, 2, 3, 4, 5, 6]),
  // The open-water photos from the triathlon set
  swimming: numbered('triathlon', [2, 3, 5]),
}

/** The athlete's own photo, or a stable stock photo for the sport. */
export function raceImage(race: DbUserRace): string {
  if (race.photo_url) return race.photo_url
  const photos = FALLBACKS[race.sport] ?? FALLBACKS.running!
  let hash = 0
  for (const ch of race.id) hash = (Math.imul(31, hash) + ch.charCodeAt(0)) | 0
  return photos[Math.abs(hash) % photos.length]
}
