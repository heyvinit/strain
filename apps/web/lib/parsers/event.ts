import * as cheerio from 'cheerio'
import type { SportType } from '../supabase'
import { HYBRID_RACE, htmlToLines, toIsoDate } from './text'

export interface EventDetails {
  name: string
  date: string
  city: string
  country: string
  sport: SportType
  categories: { label: string; value: string }[]
}

const NOT_RACE_DAY = /regist|early ?bird|clos|last dat|deadline|expo|collect|price|open(s|ing)?\b|refund|transfer|copyright|posted|published|updated|ballot/i
const RACE_NAME = /marathon|\brun\b|\brace\b|\bswim|triathlon|hyrox|ironman|ultra|trail|\d\s?k\b/i
const PAGE_WORDS = /^(home ?page|home|register( now)?|registration|official (web)?site|welcome( to)?|event details?|overview|about( us)?)$/i

type Json = Record<string, unknown>

/** The schema.org event a page describes, wherever it is nested. */
function findEvent(node: unknown): Json | null {
  if (Array.isArray(node)) {
    for (const item of node) { const hit = findEvent(item); if (hit) return hit }
    return null
  }
  if (!node || typeof node !== 'object') return null
  const json = node as Json
  if (/Event$/.test([json['@type']].flat().join(' ')) && json.name && json.startDate) return json
  return findEvent(json['@graph'])
}

const str = (v: unknown): string =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : v && typeof v === 'object' && 'name' in v ? str((v as Json).name) : ''

function sportOf(text: string): SportType {
  if (/hyrox/i.test(text)) return 'hyrox'
  if (HYBRID_RACE.test(text)) return 'hybrid'
  if (/\bswim(ming|athon)?\b|open[ -]water/i.test(text) && !/triathlon|aquathlon/i.test(text)) return 'swimming'
  if (/triathlon|ironman|duathlon|70\.3/i.test(text)) return 'triathlon'
  if (/spartan|obstacle|tough mudder|\bocr\b/i.test(text)) return 'ocr'
  if (/cycl|gran fondo|\bride\b|brevet/i.test(text)) return 'cycling'
  return 'running'
}

/** "JP" → "Japan". */
function countryName(raw: string): string {
  if (!/^[A-Z]{2}$/.test(raw)) return raw
  return new Intl.DisplayNames('en', { type: 'region' }).of(raw) ?? raw
}

function categoriesOf(sport: SportType, name: string, text: string): EventDetails['categories'] {
  if (sport === 'hyrox') return ['Singles', 'Doubles', 'Pro', 'Relay'].map(v => ({ label: v, value: v }))
  if (sport === 'hybrid') return ['Singles', 'Doubles', 'Relay'].map(v => ({ label: v, value: v }))
  if (sport === 'triathlon') {
    return [
      { label: '70.3', value: 'Ironman 70.3', re: /70\.3/ },
      { label: 'Olympic distance', value: 'Olympic Distance', re: /olympic/i },
      { label: 'Sprint', value: 'Sprint', re: /sprint/i },
    ].filter(c => c.re.test(text)).map(({ label, value }) => ({ label, value }))
  }
  if (sport !== 'running') return []
  const found: EventDetails['categories'] = []
  const counts = new Map<number, number>()
  for (const m of text.matchAll(/(?<![\d.,₹$-])(\d{1,3}(?:\.\d{1,3})?)\s?(?:km|kms|k)\b/gi)) {
    const km = Number(m[1])
    if (km >= 3 && km <= 250) counts.set(km, (counts.get(km) ?? 0) + 1)
  }
  const near = (t: number) => [...counts.keys()].some(k => Math.abs(k - t) <= 0.3)
  if (near(42.2) || /\bfull marathon\b/i.test(text) || (/marathon/i.test(name) && !/half|ultra/i.test(name))) found.push({ label: 'Marathon', value: 'Marathon (42.2km)' })
  if (near(21.1) || /\bhalf[ -]marathon\b/i.test(text)) found.push({ label: 'Half marathon', value: 'Half Marathon (21.1km)' })
  const other = [...counts].filter(([km, n]) => ![42.2, 21.1].some(t => Math.abs(km - t) <= 1.3) && (n > 1 || [5, 10, 50, 100].includes(km)))
    .sort((a, b) => b[0] - a[0]).slice(0, 6)
  return [...found, ...other.map(([km]) => ({ label: `${km}K`, value: `${km}K` }))]
}

/** Reads the race an organiser's own page is about. Leaves out whatever isn't clearly there. */
export function parseEvent(html: string, text: string | undefined, now = new Date()): EventDetails | null {
  const $ = cheerio.load(html)
  let event: Json | null = null
  $('script[type="application/ld+json"]').each((_, el) => {
    if (event) return
    try { event = findEvent(JSON.parse($(el).text())) } catch { /* not every site writes valid JSON */ }
  })
  const ld = event as Json | null
  const lines = text ? text.split('\n').map(l => l.trim()).filter(Boolean) : htmlToLines($)
  const today = now.toISOString().slice(0, 10)

  const titles = [$('meta[property="og:title"]').attr('content'), $('title').text(), $('h1').first().text()].map(t => str(t ?? ''))
  const parts = titles
    .flatMap(t => t.split(/\s+[|–—•-]\s+|:\s+/))
    .map(t => t.replace(/^welcome to( the)?\s+/i, '').replace(/[!.\s]+$/, ''))
    .filter(t => t.length > 4 && t.length < 90 && !PAGE_WORDS.test(t) && !/^\S+\.[a-z]{2,}$/i.test(t))
  let name = str(ld?.name) || parts.find(t => /\s/.test(t) && RACE_NAME.test(t)) || parts[0] || ''
  if (!name) return null

  let date = str(ld?.startDate).slice(0, 10)
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || date < today) {
    // Race day is the coming date a page repeats most, once booking dates are set aside
    const seen = new Map<string, number>()
    const headline = [...titles, $('meta[name="description"]').attr('content') ?? '']
    for (const [i, line] of [...headline, ...lines].entries()) {
      if (line.length > 300 || NOT_RACE_DAY.test(line)) continue
      const d = toIsoDate(line)
      if (d >= today) seen.set(d, (seen.get(d) ?? 0) + (i < headline.length ? 5 : 1))
    }
    date = [...seen].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
  }

  if (!date && !RACE_NAME.test(name)) return null

  // Titles are often left on last year's edition
  if (date) name = name.replace(/\b20\d\d\b/, date.slice(0, 4))

  const place = [ld?.location].flat()[0] as Json | undefined
  const address = (place && typeof place === 'object' ? place.address : undefined) as Json | undefined
  const all = lines.join('\n')
  const sport = sportOf(`${name} ${titles.join(' ')}`)
  return {
    name, date, sport,
    city: address && typeof address === 'object' ? str(address.addressLocality) : '',
    country: address && typeof address === 'object' ? countryName(str(address.addressCountry)) : '',
    categories: categoriesOf(sport, name, all),
  }
}
