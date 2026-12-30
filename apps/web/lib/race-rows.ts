import type { DbUserRace } from './supabase'
import { normalizeUrl } from './links'
import { SPORT_LABELS, distanceLabel, formatDate, formatTime, personalBests, raceImage, sortRaces } from './races'

/** What a race row shows. Built on the server so the browser never gets the raw database record. */
export interface RaceRow {
  id: string
  href: string
  name: string
  sport: string
  sportLabel: string
  meta: string
  year: string
  time: string
  isPb: boolean
  image: string
  resultUrl: string | null
  searchText: string
}

export function toRaceRows(races: DbUserRace[], racesPath: string): RaceRow[] {
  const pbIds = new Set(personalBests(races).map(pb => pb.race.id))
  return sortRaces(races).completed.map(race => {
    const distance = distanceLabel(race)
    const sport = race.sport ?? 'running'
    return {
      id: race.id,
      href: `${racesPath}/${race.id}`,
      name: race.race_name,
      sport,
      sportLabel: SPORT_LABELS[sport] ?? 'Other',
      meta: [distance, race.city ?? race.country, formatDate(race.race_date).replace(' ', '\u00a0')].filter(Boolean).join(' · '),
      year: race.race_date?.slice(0, 4) ?? 'No date',
      time: formatTime(race.net_time),
      isPb: pbIds.has(race.id),
      image: raceImage(race),
      resultUrl: race.result_url ? normalizeUrl(race.result_url) : null,
      searchText: [race.race_name, distance, race.distance, race.city, race.country, race.race_date].join(' ').toLowerCase(),
    }
  })
}
