import type { DbUserRace } from '../supabase'
import logos from './logos.json'
import { words } from './search'

const nameKey = (s: string) => words(s).filter(w => !/^20\d\d$/.test(w)).join(' ')
const LOGOS = new Map(Object.entries(logos as Record<string, string>))

const SERIES: [RegExp, string][] = [
  [/\byoddha race\b/i, 'yoddha'], [/\bocean\s?man\b/i, 'oceanman'], [/\bdevil'?s circuit\b/i, 'devils-circuit'],
  [/\btuff ?man\b/i, 'tuffman'], [/\bbergman\b/i, 'bergman'], [/\bhell race\b/i, 'hell-race'],
]

/** Sponsors that official results put in front of a race's usual name. */
const SPONSOR = /^(tcs|bmw|bank of america|standard chartered|schneider electric|abbott) /

/** The race's own logo, matched by name so races typed by hand get one too. */
export function raceLogo(race: Pick<DbUserRace, 'race_name' | 'sport'>): string | undefined {
  const key = nameKey(race.race_name)
  const known = LOGOS.get(key) ?? LOGOS.get(key.replace(SPONSOR, ''))
  if (known) return known
  const series = race.sport === 'hyrox' ? 'hyrox' : SERIES.find(([name]) => name.test(race.race_name))?.[1]
  return series && `/events/${series}.webp`
}
