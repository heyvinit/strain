import type { RaceData } from '../types'
import { nameKey } from './leaderboard'
import { distanceFrom, HYBRID_RACE, RACE_WORD, toIsoDate } from './text'

type Json = Record<string, unknown>

// Most trusted first. "finish_time" is often the time of day, so it only counts without a start time.
const TIMES = [/^(net|chip)_?(finish_?)?time$/i, /^official_?time$/i, /over_?all_?time$|^total_?time$|^(race|result)_?time$/i, /^finish(ed|er)?_?time$/i]
const NAME = /^(full|athlete|runner|participant|display|competitor)?_?name$/i
const BIB = /^(bib|race)_?(no|number|num)?$/i

/** "1:18:04", "01:18:04.52" or "37:40.92" as H:MM:SS. */
function clock(value: unknown): string {
  const m = typeof value === 'string' && value.trim().match(/^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)(?:[.,]\d+)?$/)
  if (!m || (!m[1] && +m[2] < 10)) return ''
  const minutes = +(m[1] ?? 0) * 60 + +m[2]
  return minutes ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${m[3]}` : ''
}

function* objects(node: unknown, depth = 0): Generator<Json> {
  if (!node || typeof node !== 'object' || depth > 8) return
  if (!Array.isArray(node)) yield node as Json
  for (const child of Object.values(node)) yield* objects(child, depth + 1)
}

const field = (o: Json, key: RegExp) => {
  const hit = Object.entries(o).find(([k, v]) => key.test(k) && (typeof v === 'string' || typeof v === 'number') && String(v).trim())
  return hit ? String(hit[1]).trim() : ''
}

function finishTime(o: Json): string {
  const timed = Object.keys(o).some(k => /^start_?time$/i.test(k))
  for (const [i, key] of TIMES.entries()) {
    if (i === 3 && timed) continue
    const hit = Object.entries(o).map(([k, v]) => (key.test(k) ? clock(v) : '')).find(Boolean)
    if (hit) return hit
  }
  return ''
}

/**
 * Reads a result from the data a page loads for itself, for sites whose text is laid out in a way we can't follow.
 * Anything but exactly one athlete, or the signed-in one, is no answer.
 */
export function parseJson(bodies: unknown[], url: string, athlete: string): RaceData | null {
  const all = bodies.flatMap(b => [...objects(b)])
  const nameOf = (o: Json) => field(o, NAME) || [field(o, /^first_?name$/i), field(o, /^last_?name$/i)].filter(Boolean).join(' ')
  const results = all.filter(o => finishTime(o) && nameOf(o) && !RACE_WORD.test(nameOf(o)))
  const people = new Map(results.map(o => [`${nameKey(nameOf(o))} ${field(o, BIB)}`, o]))
  const own = [...people].filter(([key]) => nameKey(athlete).includes(' ') && key.startsWith(`${nameKey(athlete)} `))
  const result = people.size === 1 ? [...people.values()][0] : own.length === 1 ? own[0][1] : undefined
  if (!result) return null

  const nearby = [result, ...all.filter(o => o !== result)]
  const find = (key: RegExp, ok: (v: string) => boolean) => nearby.map(o => field(o, key)).find(v => v && ok(v)) ?? ''
  const raceName = find(/^(event|race|competition)_?(name|title)$/i, v => RACE_WORD.test(v) || /\p{L}{4}.*\s/u.test(v))
  const category = field(result, /^(race_?)?categor(y|y_?name)$|^contest_?name$/i)

  return {
    raceName,
    raceDate: toIsoDate(find(/^(event|race)?_?(start_?)?date$/i, v => !!toIsoDate(v))),
    runnerName: nameOf(result),
    bibNumber: field(result, BIB),
    distance: distanceFrom(field(result, /^(race_?)?distance(_?name)?$/i)) || distanceFrom(category) || distanceFrom(raceName),
    netTime: finishTime(result),
    overallPosition: field(result, /^over_?all_?(rank|place|position)$/i) || undefined,
    category: category || undefined,
    sport: HYBRID_RACE.test(`${url} ${raceName}`) ? 'hybrid' : undefined,
    platform: new URL(url).hostname.replace(/^www\./, ''),
  }
}
