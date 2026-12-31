import type { CheerioAPI } from 'cheerio'
import type { RaceData } from '../types'

/**
 * Reads a single athlete's result from the visible text of a page.
 *
 * Nearly every timing site shows a label next to its value ("Chip time" then
 * "05:22:57"), so matching labels works on sites we have never seen, without a
 * parser per site.
 */

const TIME = /(?<![\d:])(\d{1,2}:[0-5]\d:[0-5]\d)(?![\d:])/
const SHORT_TIME = /(?<![\d:])([0-5]?\d:[0-5]\d)(?![\d:])/
export const RACE_WORD = /marathon|\brun\b|\brace\b|triathlon|duathlon|hyrox|ironman|\bultra\b|\btrail\b|\b\d{1,3}\s?k(m)?\b|\b20\d\d\b/i
/** Fitness races in the style of Hyrox that aren't Hyrox. */
export const HYBRID_RACE = /yoddha\s?race|\bdeka\s?(?:fit|mile|strong|ultra)\b|\bathx\b|\bturf games\b|\bhybrid (?:race|games|fitness|challenge|championship)|\b(?:fitness|functional) rac(?:e|ing)\b/i
const NOT_A_NAME = /\b(result|detail|certificate|share|search|event|home|back|skip|video|live|feed|lookup|filter|menu|split|analysis|dashboard|leaderboard|gallery|download|login|sign|official|time|rank|about|contact|finish|member|team|cookie|privacy|overall|gender|male|female|division|category|timing|content|photo|track|tracking|participant|results|details|photos|events|splits)\b/i

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** Any clear date as YYYY-MM-DD. Returns '' when day and month can't be told apart. */
export function toIsoDate(raw: string): string {
  const iso = (y: number, m: number, d: number) =>
    y >= 1970 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31
      ? `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : ''
  const month = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1

  let m = raw.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/)
  if (m) return iso(+m[1], +m[2], +m[3])
  const names = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*'
  m = raw.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s\\-/]+${names}\\.?,?[\\s\\-/]+(\\d{4})\\b`, 'i'))
  if (m) return iso(+m[3], month(m[2]), +m[1])
  m = raw.match(new RegExp(`\\b${names}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, 'i'))
  if (m) return iso(+m[3], month(m[1]), +m[2])
  m = raw.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/)
  if (m && +m[1] > 12) return iso(+m[3], +m[2], +m[1])
  if (m && (+m[2] > 12 || m[1] === m[2])) return iso(+m[3], +m[1], +m[2])
  return ''
}

/** Text of a page that hasn't been run in a browser, one line per text node. */
export function htmlToLines($: CheerioAPI): string[] {
  const lines: string[] = []
  $('body').find('*').addBack().contents().each((_, node) => {
    if (node.type !== 'text') return
    const parent = (node.parent as { name?: string } | null)?.name ?? ''
    if (/^(script|style|noscript|option|template)$/.test(parent)) return
    lines.push($(node).text())
  })
  return lines
}

export function distanceFrom(text: string): string {
  if (/half[\s-]*marathon/i.test(text)) return '21.1 KM'
  const m = text.match(/(?<![\d.])(\d{1,3}(?:\.\d+)?)\s*(km|kms|k|kilomet(?:er|re)s?|mi|miles?)\b/i)
  if (m) return `${Number(m[1])} ${/^mi/i.test(m[2]) ? 'MI' : 'KM'}`
  if (/\bmarathon\b/i.test(text)) return '42.2 KM'
  return ''
}

/** "HALF MARATHON" on its own is a distance, not the name of a race. */
const ONLY_DISTANCE = /^(?:(?:half|full|ultra|open)[\s-]*)?marathon$|^\d{1,3}(?:\.\d+)?\s*(?:km|kms|k|mi|miles?)(?:\s+run)?$/i

const seconds = (t: string) => t.split(':').reduce((sum, part) => sum * 60 + Number(part), 0)

/** Whether a finish time and a pace, per km or per mile, add up to this distance. */
function fitsPace(distance: string, netTime: string, pace: string): boolean {
  const covered = seconds(netTime) / seconds(pace)
  const [n, unit] = distance.split(' ')
  const km = Number(n) * (unit === 'MI' ? 1.609 : 1)
  return Math.abs(covered / km - 1) < 0.1 || Math.abs(covered * 1.609 / km - 1) < 0.1
}

const looksLikeName = (s: string) =>
  /^[\p{L}][\p{L}.'’,-]*(?:\s+[\p{L}][\p{L}.'’,-]*){1,4}$/u.test(s) && s.length <= 50 &&
  !NOT_A_NAME.test(s) && !RACE_WORD.test(s)

/** "Ghelani, Vinit (IND)" → "Vinit Ghelani" */
const tidyName = (s: string) =>
  s.replace(/\s*\([A-Z]{2,3}\)\s*$/, '').replace(/^([^,]+),\s*([^,]+)$/, '$2 $1').trim()

export function parseText(rawLines: string[], url: string, headings: string[] = []): RaceData | null {
  const lines = rawLines.join('\n')
    // "1h 18m 4s", also when each part sits on its own line, and "37:40.92"
    .replace(/(?<![\d:.])(\d{1,2})\s*(?:h|hrs?|hours?)\s*:?\s*(\d{1,2})\s*(?:m|mins?|minutes?)\s*:?\s*(\d{1,2})\s*(?:s|secs?|seconds?)\b/gi,
      (_, h, m, s) => `${h}:${m.padStart(2, '0')}:${s.padStart(2, '0')}`)
    .replace(/(?<![\d:])([1-5]\d):([0-5]\d)[.,]\d{1,3}\b/g, '0:$1:$2')
    // "01:28:24:257" and a pace of "4 Minute 12 Second"
    .replace(/(?<![\d:])(\d{1,2}:[0-5]\d:[0-5]\d):\d{3}\b/g, '$1')
    .replace(/(?<![\d:.])(\d{1,2}) ?min(?:ute)?s? (\d{1,2}) ?sec(?:ond)?s?\b/gi, (_, m, s) => `${m}:${s.padStart(2, '0')}`)
    .split(/[\n\t]/)
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  // Some sites print the value above its label. Decided once, from the finish time.
  let valueFirst = false

  // The value belonging to a label: on the same line, or on one of the next two.
  function valueOf(label: RegExp, value: RegExp, skip?: RegExp): { value: string; at: number } | null {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line.length > 80 || !label.test(line) || skip?.test(line)) continue
      const rest = line.replace(label, ' ')
      const same = rest.match(value)
      if (same) return { value: (same[1] ?? same[0]).trim(), at: i }
      if (valueFirst) {
        const above = lines[i - 1]?.match(value)
        if (above) return { value: (above[1] ?? above[0]).trim(), at: i - 1 }
        continue
      }
      for (let j = i + 1; j <= i + 2 && j < lines.length; j++) {
        const next = lines[j].match(value)
        if (next) return { value: (next[1] ?? next[0]).trim(), at: j }
        // Anything but bare punctuation is another label; a dash means "no value"
        if (/[\p{L}\d—–-]/u.test(lines[j])) break
      }
    }
    return null
  }

  const timeOf = (label: RegExp, skip?: RegExp) =>
    valueOf(label, TIME, skip)?.value ?? ''

  const notFinish = /pace|speed|split|start|of day|\bgun\b|gross/i
  const findGunTime = () => timeOf(/\b(gun|gross|clock)\b.*\btime\b|^timing \(gun/i)
  const findNetTime = () =>
    timeOf(/\b(chip|net|netto)\b.*\btime\b|\btiming \(chip/i, notFinish) ||
    timeOf(/\b(official|finish(er|ing)?|overall|total|final|race|result)\s*time\b/i, notFinish) ||
    timeOf(/^(time|finish|result|finished in)\s*:?$/i, notFinish)
  let netTime = findNetTime()
  if (!netTime) {
    valueFirst = true
    netTime = findNetTime()
    valueFirst = !!netTime
  }
  const gunTime = findGunTime()
  netTime ||= gunTime
  if (!netTime) {
    // Under an hour: "Finish time 45:12"
    const short = valueOf(/\b(chip|net|official|finish(er|ing)?|overall|total|race)\s*time\b/i, /(?<![\d:])([1-5]\d:[0-5]\d)(?![\d:])/, notFinish)?.value
    if (short) netTime = `0:${short}`
  }
  if (!netTime) return null

  const rankOf = (label: RegExp) => {
    const hit = valueOf(label, /^\D{0,3}(\d{1,6}(?:\s*(?:\/|of)\s*\d{1,6})?)(?:st|nd|rd|th)?\b(?![:.]\d)/i, /speed|pace|time/i)
    if (!hit) return undefined
    if (/\/|of/i.test(hit.value)) return hit.value.replace(/\s*(\/|of)\s*/i, ' / ')
    // Value-first pages stack them: 1281, 2062, "Overall"
    if (valueFirst) {
      const rank = lines[hit.at - 1]?.match(/^\d{1,6}$/)?.[0]
      return rank && +rank <= +hit.value ? `${rank} / ${hit.value}` : hit.value
    }
    const total = lines[hit.at + 1]?.match(/^(?:\/|of)\s*(\d{1,6})$/i)
    return total ? `${hit.value} / ${total[1]}` : hit.value
  }

  // Where the result came from: sport first, since it changes how the rest reads.
  const hay = [url, ...headings, ...lines.slice(0, 60)].join(' ')

  // Page headings and body come before the tab title, which often holds the site's slogan
  const nameHeadings = headings.slice().reverse()
  const pieces = [...headings.flatMap(h => h.split(/\s+[-–—|~]\s+|:\s/)), ...lines.slice(0, 40)]
    .map(s => s.trim()).filter(Boolean)
  const labelledRace = valueOf(/^(race|event)(?: name)?\s*:\s*/i, /^\s*(.*\p{L}{4}.*)$/u)?.value
  let raceName = (labelledRace && !ONLY_DISTANCE.test(labelledRace) ? labelledRace : undefined) ??
    pieces.find(s => s.length >= 5 && s.length <= 90 && RACE_WORD.test(s) && /\p{L}{3}/u.test(s) &&
      !toIsoDate(s) && !TIME.test(s) && !ONLY_DISTANCE.test(s) && !/©|copyright|rights reserved|results?$|^(race|result|share|search|find|half marathon|full marathon|marathon)\b(?!.*20\d\d)/i.test(s)) ?? ''

  // Triathlon has to be the race itself: timing companies also mention it in their own footer
  const sport = /hyrox|roxfit/i.test(hay) ? 'hyrox'
    : HYBRID_RACE.test([url, ...headings, raceName].join(' ')) ? 'hybrid'
    : /triathlon|ironman/i.test([url, ...headings, raceName].join(' ')) ? 'triathlon' : undefined

  const withBib = lines.slice(0, 40).map(l => l.match(/^(\p{L}[\p{L}\s.'’-]{3,45}?)\s*#\s?(\d{1,7})$/u)).find(m => m && looksLikeName(m[1]))
  const labelledName = valueOf(/^(name|runner|athlete|participant|competitor|finisher|member 1|team members?)\s*:?\s*/i, /^(\p{L}[\p{L}\s.,'’()-]{2,50})$/u)?.value
  const runnerName = tidyName(withBib?.[1] ?? (labelledName && !NOT_A_NAME.test(labelledName) ? labelledName : 
    [...lines.slice(0, 40), ...nameHeadings.flatMap(h => h.split(/\s+[-–—|]\s+|:\s/))].find(looksLikeName) ?? ''))

  // A time with nobody attached to it is a leaderboard, a clock or an advert
  const bibNumber = valueOf(/^bib\s*(?:number|no\.?|#)?\s*[:#]?/i, /^[^\da-z]{0,3}([A-Z]{0,3}\d{1,7})$/i)?.value ?? withBib?.[2] ?? ''
  if (!runnerName && !bibNumber) return null

  let distance = valueOf(/^(distance|race distance|course|event|race category)\b\s*:?/i, /^(.*(?:\d\s*(?:k|km|kms|mi|miles?)\b|marathon).*)$/i)?.value ?? ''
  distance = distanceFrom(distance)
  const pace = valueOf(/\bpace\b/i, SHORT_TIME)?.value ??
    valueOf(/\bpace\b/i, /^00:(\d{2}:\d{2})$/)?.value
  if (!distance) {
    // A line that is only a distance. The longest is the race, shorter ones are splits.
    const alone = lines.filter(l => ONLY_DISTANCE.test(l)).map(distanceFrom)
      .sort((a, b) => parseFloat(b) - parseFloat(a))
    const named = distanceFrom(raceName)
    distance = named || alone[0] || ''
    // "Nagpur Marathon" also has a half and a 10K, so its name only counts if the numbers agree
    if (named === '42.2 KM' && sport !== 'triathlon') {
      if (pace && seconds(pace)) distance = [named, ...alone].find(d => fitsPace(d, netTime, pace)) ?? ''
      else if (seconds(netTime) < 2 * 3600 || (alone.length && !alone.includes(named))) distance = ''
    }
  }

  if (sport === 'hyrox') {
    const division = valueOf(/^division\s*:?/i, /(\S.*)$/)?.value ?? ''
    distance = (`${division} ${headings.join(' ')}`.match(/relay|doubles|\bpro\b/i)?.[0] ?? 'Singles')
      .toLowerCase().replace(/^./, c => c.toUpperCase())
    const year = raceName.match(/\b20\d\d\b/)?.[0] ?? ''
    const place = raceName.replace(/hyrox|\b20\d\d\b|singles|doubles|\bpro\b|relay|for every body/gi, ' ').replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '')
    raceName = place ? `Hyrox ${place} ${year}`.trim() : ''
  }

  if (sport === 'hybrid') {
    distance = `${headings.join(' ')} ${lines.slice(0, 60).join(' ')}`.match(/\b(relay|doubles)\b/i)?.[0].toLowerCase().replace(/^./, c => c.toUpperCase()) ?? 'Singles'
  }

  const dateLine = lines.find(l => l.length <= 60 && toIsoDate(l) && !/©|updated|copyright|birth/i.test(l)) ?? ''
  const category = valueOf(/^(age (?:group|category)|category|division)\s*[-:]?\s*/i, /^((?=.*(?:\d\s*\+?\s*(?:-|to)\s*\d|\d\+|\b(?:men|women|male|female|open|masters?|seniors?|veterans?|juniors?)\b))[\p{L}\d][\p{L}\d\s+/-]{1,30})$/iu)?.value

  return {
    raceName,
    raceDate: toIsoDate(dateLine),
    runnerName,
    bibNumber,
    distance,
    netTime,
    gunTime: gunTime && gunTime !== netTime ? gunTime : undefined,
    pace,
    overallPosition: rankOf(/^(over ?all(?: rank| place| position)?|rank \(m\/w\)|rank|place|position)\s*:?\s*/i),
    categoryPosition: rankOf(/^(age group(?: rank| place| \(.*\))|category (?:rank|place|position)|division (?:rank|place)|rank \(ag\))\s*:?\s*/i),
    category,
    sport,
    platform: new URL(url).hostname.replace(/^www\./, ''),
  }
}
