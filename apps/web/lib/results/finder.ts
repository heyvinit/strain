import { EVENTS, searchEvents } from '../events'
import type { RaceEvent } from '../events'
import { indexEvent, match, plain, words } from '../events/search'
import { distanceFrom } from '../parsers/text'
import { parseYoddha } from '../parsers/yoddha'
import type { RaceData } from '../types'
import { resultPages } from './sites'

// Finds past races, and a person's result in them, on the timing sites that let
// us search. Others only get a link to their own results page.

type Source = 'mysamay' | 'nyrr' | 'yoddha'

export interface PastRace {
  /** Missing when the results can only be searched on the organiser's site. */
  source?: Source
  id: string
  name: string
  date: string
  /** Shown when there's no exact date, such as "2025-26 season". */
  when?: string
  city: string
  sport?: RaceEvent['sport']
  logo?: string
  url?: string
  /** The page with the other years' results. */
  years?: string
}

export interface Match {
  url: string
  data: RaceData
  /** NYRR's own id for this person, which leads to their other races there. */
  runner?: number
}

type Json = Record<string, unknown>
const HOUR = 3600
const MOST = 12
const text = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim() : '')
const list = (v: unknown) => (Array.isArray(v) ? v as Json[] : [])

async function getJson(url: string, options: { body?: object; headers?: Record<string, string>; keep?: number } = {}): Promise<unknown> {
  const { body, headers, keep } = options
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }), ...headers },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
    ...(keep ? { next: { revalidate: keep } } : { cache: 'no-store' as const }),
  })
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`)
  return res.json()
}

function clock(total: unknown): string {
  const s = Math.round(Number(total))
  if (!(s > 0)) return ''
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':')
}

// ─── Races ────────────────────────────────────────────────────────────────────

const NOT_A_RACE = /training|kickoff|virtual|volunteer|\btr \d|open run|clinic|stage \d/i

/** "New Delhi Marathon 26" and "Udupi 113 Triathlon ' 26" */
const fullYear = (name: string) => name.replace(/\s*['’]?\s*(?<!\d)(2\d)$/, ' 20$1')

async function mysamayRaces(): Promise<PastRace[]> {
  const json = await getJson('https://mysamay.in/events-srv/race/result/events/published', { keep: HOUR }) as Json
  return list(json.data).filter(e => !e.private && !NOT_A_RACE.test(text(e.name))).map(e => ({
    source: 'mysamay', id: text(e._id), name: fullYear(text(e.name)), date: text(e.eventDate).slice(0, 10), city: text(e.city),
  }))
}

const YODDHA = 'https://prod.api.theyoddharace.com/api/v1'

async function yoddhaRaces(): Promise<PastRace[]> {
  const seasons = list(await getJson(`${YODDHA}/event/get-all-seasons-list/`, { keep: 24 * HOUR }))
  const perSeason = await Promise.all(seasons.map(async season => {
    const events = list(await getJson(`${YODDHA}/event/get-all-events-list/?season_uuid=${text(season.uuid)}`, { keep: 24 * HOUR }))
    return events.map(e => ({
      source: 'yoddha' as const, id: text(e.uuid), name: `The Yoddha Race ${text(e.event_name)}`, date: '',
      when: `${text(season.year_range)} season`, city: text(e.event_name),
    }))
  }))
  return perSeason.reverse().flat()
}

const NYRR = 'https://rmsprodapi.nyrr.org/api/v2'
const askNyrr = (path: string, body: object, keep?: number) =>
  getJson(`${NYRR}/${path}`, { body, keep, headers: { Origin: 'https://results.nyrr.org', Referer: 'https://results.nyrr.org/' } }) as Promise<Json>

async function nyrrRaces(query: string): Promise<PastRace[]> {
  const json = await askNyrr('events/search', { searchString: query, pageIndex: 1, pageSize: 60 }, HOUR)
  return list(json.items).filter(e => !NOT_A_RACE.test(text(e.eventName))).map(e => ({
    source: 'nyrr', id: text(e.eventCode), name: text(e.eventName), date: text(e.startDateTime).slice(0, 10), city: 'New York',
  }))
}

const SPONSOR = new Set(['tata', 'tcs', 'bmw', 'wipro', 'the'])
const isRace = (race: PastRace, event: RaceEvent) => {
  const name = new Set([...words(race.name), ...words(race.city)])
  return words(event.name).filter(w => !SPONSOR.has(w)).every(w => name.has(w)) &&
    /\bhalf\b/i.test(race.name) === /\bhalf\b/i.test(event.name)
}

const NEW_YORK = /new york|\bnyc|nyrr|brooklyn|bronx|queens|staten|manhattan|central park|\bunited .*half/i

export async function findRaces(query: string, now = new Date()): Promise<PastRace[]> {
  const year = query.match(/\b20\d\d\b/)?.[0]
  const name = query.replace(/\b20\d\d\b/g, ' ').replace(/\s+/g, ' ').trim()
  if (!name) return []

  // "TMM" and misspellings are understood by the upcoming race search, so its answer is searched for too
  const { events: known, guess: unsure } = searchEvents(name, 12, now)
  const inNewYork = NEW_YORK.test(name) ? name : known.find(e => e.city === 'New York')?.name.replace(/^TCS /, '')
  const [mysamay, yoddha, nyrr] = await Promise.all([
    mysamayRaces(), yoddhaRaces(), inNewYork ? nyrrRaces(inNewYork) : [],
  ].map(p => Promise.resolve(p).catch((e): PastRace[] => { console.error('[results] race list', String(e)); return [] })))

  const local = [...mysamay, ...yoddha]
  const index = local.map(race => indexEvent({
    ...race, sport: race.source === 'yoddha' ? 'hybrid' : 'running', country: 'India', categories: [], race,
  }))
  const { hits, guess } = match(index, name)
  const found = new Map<string, PastRace>()
  const add = (races: PastRace[]) => races.forEach(r => found.set(`${r.source}${r.id}`, r))
  const same = local.filter(r => known.some(e => isRace(r, e)))
  // A guess at the spelling only counts when the race list doesn't know better
  if (!guess || !same.length) add(hits.map(h => h.event.race))
  add(same)
  add(nyrr)

  const today = now.toISOString().slice(0, 10)
  const inYear = (r: PastRace) => !year || (r.date ? r.date.startsWith(year) : `${r.when} `.includes(year) || `${r.when}`.includes(`-${year.slice(2)} `))
  const races = [...found.values()].filter(r => (!r.date || r.date <= today) && inYear(r))
    .sort((a, b) => Number(isKnown(b, known)) - Number(isKnown(a, known)) || b.date.localeCompare(a.date))
    .slice(0, 12)
    .map(r => ({ ...r, logo: r.source === 'yoddha' ? '/events/yoddha.webp' : EVENTS.find(e => isRace(r, e))?.logo }))

  if (unsure && races.length) return races
  const elsewhere = known.filter(e => !races.some(r => isRace(r, e)))
    .map((e): PastRace => {
      // The list keeps the date of an edition that has just been run
      const listed = EVENTS.find(r => r.id === e.id)?.date ?? ''
      const date = listed && listed <= today && (!year || listed.startsWith(year)) ? listed : ''
      const edition = year ?? date.slice(0, 4)
      return { id: e.id, name: edition ? `${e.name} ${edition}` : e.name, date, city: e.city, sport: e.sport, logo: e.logo, ...resultPages(e) }
    })
    .sort((a, b) => b.date.localeCompare(a.date))
  return [...races, ...elsewhere]
}
const isKnown = (race: PastRace, known: RaceEvent[]) => known.some(e => isRace(race, e))

// ─── Results ──────────────────────────────────────────────────────────────────

/** "Asha Devi Rao" may have entered as "Asha Rao" or "Rao Asha". */
function spellings(name: string): string[] {
  const parts = name.split(' ')
  const [first, last] = [parts[0], parts[parts.length - 1]]
  return [...new Set([name, `${first} ${last}`, `${last} ${first}`])]
}

/** The first spelling that finds anyone. */
async function firstFound<T>(query: string, search: (q: string) => Promise<T[]>): Promise<T[]> {
  for (const q of /\d/.test(query) ? [query] : spellings(query)) {
    const found = await search(q)
    if (found.length) return found
  }
  return []
}

async function mysamayResults(id: string, query: string): Promise<Match[]> {
  const race = (await mysamayRaces()).find(r => r.id === id)
  if (!race) return []
  const people = await firstFound(query, async q => {
    const json = await getJson(`https://mysamay.in/events-srv/race/result/${id}`, {
      body: { eventId: id, category: null, gender: null, ageGroup: null, ageMin: null, ageMax: null, bibNumber: q },
    }) as Json
    return list(json.data).filter(p => !p.isDisqualified && clock(p.chipTime || p.officialTime))
  })
  return people.map(p => {
    const contest = text(p.raceCategory)
    const of = (rank: unknown, count: unknown) => (rank ? [rank, count].filter(Boolean).join(' / ') : undefined)
    return {
      url: `https://mysamay.in/race/results/${id}/${encodeURIComponent(text(p.bibNumber))}/${text(p.categoryId)}`,
      data: {
        raceName: race.name, raceDate: race.date, runnerName: text(p.fullName), bibNumber: text(p.bibNumber),
        distance: distanceFrom(contest) || contest, netTime: clock(p.chipTime || p.officialTime), gunTime: clock(p.gunTime) || undefined,
        overallPosition: of(p.overallRank, p.overAllCount), categoryPosition: of(p.ageGroupRank, p.ageGroupCount),
        category: text(p.ageGroup) || undefined, sport: /triathlon/i.test(race.name) ? 'triathlon' : 'running', platform: 'mysamay.in',
      },
    }
  })
}

const nyrrLink = (code: string, bib: string) => `https://results.nyrr.org/event/${encodeURIComponent(code)}/result/${encodeURIComponent(bib)}`
const nyrrRace = (race: Json, r: { bib: unknown; name: string; time: unknown; pace: unknown }): RaceData => ({
  raceName: text(race.eventName), raceDate: text(race.startDateTime).slice(0, 10), runnerName: r.name, bibNumber: text(r.bib),
  distance: text(race.distanceName), netTime: text(r.time), pace: text(r.pace) || undefined, sport: 'running', platform: 'NYRR',
})

async function nyrrResults(id: string, query: string): Promise<Match[]> {
  const [details, people] = await Promise.all([
    askNyrr('events/details', { eventCode: id }, 24 * HOUR),
    firstFound(query, async q => list((await askNyrr('runners/finishers-filter', {
      eventCode: id, searchString: q, pageIndex: 1, pageSize: 50, sortColumn: 'overallTime', sortDescending: false,
    })).items)),
  ])
  return people.filter(p => text(p.overallTime)).map(p => ({
    url: nyrrLink(id, text(p.bib)),
    runner: Number(p.runnerId) || undefined,
    data: {
      ...nyrrRace(details.eventDetails as Json, { bib: p.bib, name: `${text(p.firstName)} ${text(p.lastName)}`.trim(), time: p.overallTime, pace: p.pace }),
      gunTime: text(p.gunTime) || undefined, overallPosition: text(p.overallPlace) || undefined, categoryPosition: text(p.genderPlace) || undefined,
      category: p.gender === 'M' ? 'Male' : p.gender === 'W' || p.gender === 'F' ? 'Female' : undefined,
    },
  }))
}

/** Every other race NYRR has under the same runner. */
export async function nyrrHistory(runner: number, name: string): Promise<Match[]> {
  const json = await askNyrr('runners/races', {
    runnerId: runner, searchString: null, year: null, distance: null, pageIndex: 1, pageSize: 50, sortColumn: 'EventDate', sortDescending: true,
  })
  return list(json.items).filter(r => text(r.actualTime) && !/virtual/i.test(text(r.eventName))).map(r => ({
    url: nyrrLink(text(r.eventCode), text(r.bib)), data: nyrrRace(r, { bib: r.bib, name, time: r.actualTime, pace: r.actualPace }),
  }))
}

async function yoddhaResults(id: string, query: string): Promise<Match[]> {
  const people = list(await getJson(`${YODDHA}/participants/search-participants-eventwise/?event_id=${id}`))
  const found = await firstFound(query, async q => people.filter(p => (/\d/.test(q)
    ? plain(text(p.bib)) === plain(q)
    : ` ${plain(text(p.name))} `.includes(plain(q)))))
  // Each result is its own page, so read only the ones we'll show, and one more to know there are others
  found.sort((a, b) => Number(plain(text(b.name)) === plain(query)) - Number(plain(text(a.name)) === plain(query)))
  const matches = await Promise.all(found.slice(0, MOST + 1).map(async p => {
    const url = `https://theyoddharace.com/ParticipantDetails?uuid=${text(p.uuid)}`
    return { url, data: (await parseYoddha(url)).data }
  }))
  return matches.flatMap(m => (m.data ? [{ ...m, data: m.data }] : []))
}

const ID: Record<Source, RegExp> = { mysamay: /^[0-9a-f-]{36}$/i, yoddha: /^[0-9a-f-]{36}$/i, nyrr: /^[\w-]{2,20}$/ }
export const isSource = (source: unknown, id: unknown): source is Source =>
  typeof source === 'string' && Object.hasOwn(ID, source) && ID[source as Source].test(String(id))

/** People in a race whose name or bib matches. Exact names come first. */
export async function findResults(source: Source, id: string, query: string): Promise<{ matches: Match[]; more: boolean }> {
  const found = await { mysamay: mysamayResults, nyrr: nyrrResults, yoddha: yoddhaResults }[source](id, query)
  const exact = (m: Match) => Number(plain(m.data.runnerName) === plain(query) || plain(m.data.bibNumber) === plain(query))
  return { matches: found.sort((a, b) => exact(b) - exact(a)).slice(0, MOST), more: found.length > MOST }
}
