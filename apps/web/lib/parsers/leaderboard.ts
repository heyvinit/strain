import type { CheerioAPI } from 'cheerio'
import type { RaceData } from '../types'
import { distanceFrom, toIsoDate } from './text'

const TIME = /^\d{1,2}:[0-5]\d:[0-5]\d$/

/** Name parts in any order: "MEHTA Aarav" and "Aarav Mehta" are the same person. */
export const nameKey = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/\p{L}+/gu)?.sort().join(' ') ?? ''

/**
 * Finds one athlete's row in a full results list by their own name.
 * Two people with that name, or none, is no answer: a guess could show someone else's result.
 */
export function parseLeaderboard($: CheerioAPI, url: string, athlete: string): RaceData | null {
  const wanted = nameKey(athlete)
  if (!wanted.includes(' ')) return null

  const text = (el: Parameters<CheerioAPI>[0]) => $(el).text().replace(/\s+/g, ' ').trim()
  const found: { cells: string[]; heads: string[] }[] = []
  $('table').each((_, table) => {
    const heads = $(table).find('tr').first().children('th, td').get().map(c => text(c).toLowerCase())
    $(table).find('tr').each((_, row) => {
      const cells = $(row).children('td').get().map(text)
      if (cells.some(c => nameKey(c) === wanted) && cells.some(c => TIME.test(c))) found.push({ cells, heads })
    })
  })
  if (found.length !== 1) return null

  const { cells, heads } = found[0]
  const column = (label: RegExp) => { const i = heads.findIndex(h => label.test(h)); return i < 0 ? '' : cells[i] ?? '' }
  const headings = $('h1, h2, h3').get().map(text).filter(Boolean)
  const title = headings.find(h => /\p{L}{3}/u.test(h) && /\b20\d\d\b/.test(h)) ?? ''
  const rank = column(/^(rank|pos(ition)?|place|overall|#)$/) || (/^\d{1,5}$/.test(cells[0]) ? cells[0] : '')
  const time = column(/\b(net|chip)\b/) || column(/time/)

  return {
    raceName: title,
    raceDate: headings.map(toIsoDate).find(Boolean) ?? '',
    runnerName: athlete,
    bibNumber: column(/\bbib\b/),
    distance: headings.map(h => h.length <= 20 ? distanceFrom(h) : '').find(Boolean) || distanceFrom(title),
    netTime: TIME.test(time) ? time : cells.find(c => TIME.test(c)) ?? '',
    overallPosition: rank || undefined,
    // A cell shared between rows shifts the later columns, so only trust them when they line up
    category: (cells.length === heads.length && column(/age|category/)) || undefined,
    platform: new URL(url).hostname.replace(/^www\./, ''),
  }
}
