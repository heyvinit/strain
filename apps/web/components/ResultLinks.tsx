'use client'

import { useRef, useState } from 'react'
import { Check, ChevronDown, Link2, Loader2 } from 'lucide-react'
import type { DbUserRace } from '@/lib/supabase'
import type { RaceData } from '@/lib/types'
import { distanceMeters } from '@/lib/races'
import { DistancePicker, Field, SPORT_DISTANCES, SportPicker } from './RaceFields'
import type { SportKey } from './RaceFields'

/** Each link can open a browser on the server, so only a few are read at a time. */
const AT_ONCE = 3
const MOST = 30

interface Item {
  url: string
  state: 'waiting' | 'reading' | 'read' | 'unread' | 'saved'
  /** The race is on the list to be added. */
  on: boolean
  already: boolean
  /** What the page said, kept so ranks and pace are saved too. */
  data: Partial<RaceData>
  raceName: string
  raceDate: string
  sport: SportKey
  distance: string
  netTime: string
  problem: string
}

/** The web addresses in whatever was pasted: one per line, in a sentence, or run together. */
export function linksIn(text: string): string[] {
  const parts = text.replace(/(?<!^)(?=https?:\/\/)/gi, ' ').split(/[\s,]+/)
  const links = parts
    .map(p => p.replace(/^[<("']+|[>)"'.;]+$/g, ''))
    .filter(p => /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?\/\S+$/i.test(p))
    .map(p => (/^https?:/i.test(p) ? p : `https://${p}`))
  return [...new Set(links)]
}

/** A race name spelled out in the link, such as /sydney-marathon-2026/. Ignores codes and ids. */
function nameFromUrl(url: string): string {
  try {
    const words = new URL(url).pathname.split('/')
      .find(s => /^[a-z]{2,}([-_+][a-z0-9]+)+$/i.test(s) && /marathon|run|race|triathlon|hyrox|half|ultra/i.test(s))
    return words ? words.replace(/[-_+]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : ''
  } catch {
    return ''
  }
}

const site = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url } }
export const sameLink = (url: string) => url.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')
const day = (iso: string) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const TIME = /^(\d{1,2}:)?\d{1,2}:\d{2}$/

/** What still has to be filled in before this race can be saved. */
function missing(item: Item): string[] {
  return [
    !item.raceName.trim() && 'race name',
    !item.distance.trim() && 'distance',
    !TIME.test(item.netTime.trim()) && 'finish time',
  ].filter(Boolean) as string[]
}

async function readLink(url: string): Promise<{ data?: RaceData; problem?: string }> {
  try {
    const res = await fetch('/api/scrape', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(70_000),
    })
    const json = await res.json()
    if (json.success && json.data) return { data: json.data }
    return {
      problem: json.hint ? json.hint : json.isLeaderboardPage
        ? 'This link shows everyone’s results and we couldn’t find your name on it.'
        : `We couldn’t read this one from ${site(url)}.`,
    }
  } catch {
    return { problem: `${site(url)} took too long to answer.` }
  }
}

/** Paste one result link or many. Each is read, checked on one list, then all are added together. */
export default function ResultLinks({ onAdded, onBack }: {
  onAdded: (races: DbUserRace[]) => void
  onBack: () => void
}) {
  const [text, setText] = useState('')
  const [items, setItems] = useState<Item[] | null>(null)
  const [open, setOpen] = useState('')
  const [saving, setSaving] = useState<{ done: number; of: number } | null>(null)
  const [error, setError] = useState('')
  const saved = useRef<DbUserRace[]>([])

  const found = linksIn(text)
  const links = found.slice(0, MOST)

  const change = (url: string, patch: Partial<Item>) =>
    setItems(list => list?.map(i => (i.url === url ? { ...i, ...patch } : i)) ?? null)

  async function read(e: React.FormEvent) {
    e.preventDefault()
    if (!links.length) return
    setItems(links.map(url => ({
      url, state: 'waiting', on: true, already: false, data: {},
      raceName: '', raceDate: '', sport: 'running', distance: '', netTime: '', problem: '',
    })))
    window.scrollTo(0, 0)

    const mine = await fetch('/api/races').then(r => r.json())
      .then(json => new Map<string, string>((json.races ?? [])
        .filter((r: DbUserRace) => r.result_url)
        .map((r: DbUserRace) => [sameLink(r.result_url!), r.race_name])))
      .catch(() => new Map<string, string>())

    const queue = links.filter(url => {
      const raceName = mine.get(sameLink(url))
      if (raceName === undefined) return true
      change(url, { state: 'read', on: false, already: true, raceName })
      return false
    })
    async function worker() {
      for (let url = queue.shift(); url; url = queue.shift()) {
        change(url, { state: 'reading' })
        const { data, problem } = await readLink(url)
        change(url, data
          ? {
              state: 'read', data, raceName: data.raceName, raceDate: data.raceDate,
              distance: data.distance, netTime: data.netTime,
              sport: data.sport && data.sport in SPORT_DISTANCES ? data.sport as SportKey : 'running',
            }
          : { state: 'unread', problem: problem ?? '', raceName: nameFromUrl(url) })
        if (links.length === 1) setOpen(url)
      }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, worker))
  }

  const busy = items?.some(i => i.state === 'waiting' || i.state === 'reading') ?? false
  const chosen = items?.filter(i => i.on && (i.state === 'read' || i.state === 'unread')) ?? []
  const ready = chosen.filter(i => !missing(i).length)
  const unfinished = chosen.length - ready.length

  async function save() {
    setError('')
    let failed = 0
    // One after another: each save also updates personal bests
    for (const [n, item] of ready.entries()) {
      setSaving({ done: n, of: ready.length })
      try {
        const res = await fetch('/api/passport/add', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            platform: 'Manual', ...item.data,
            raceName: item.raceName.trim(), raceDate: item.raceDate, sport: item.sport,
            distance: item.distance.trim(), netTime: item.netTime.trim(),
            result_url: item.url, status: 'completed',
          }),
        })
        const json = await res.json()
        if (!json.success) throw new Error(json.error)
        saved.current.push(json.race)
        change(item.url, { state: 'saved', on: false })
      } catch {
        failed++
      }
    }
    setSaving(null)
    if (failed) {
      setError(`${failed} ${failed === 1 ? 'race wasn’t' : 'races weren’t'} added. Please try again.`)
    } else if (!unfinished) {
      onAdded(saved.current)
    }
  }

  // ── Paste ──────────────────────────────────────────────────────────────────

  if (!items) {
    return (
      <form onSubmit={read}>
        <div className="mb-4 rounded-3xl border border-[#EBEBEB] bg-white p-5">
          <label htmlFor="result-links" className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#111]">
            <Link2 size={14} color="#B33400" aria-hidden /> Paste your result links
          </label>
          <textarea
            id="result-links"
            value={text}
            onChange={e => setText(e.target.value)}
            rows={6}
            autoFocus
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby="result-links-help"
            placeholder={'https://racetik.com/p/...\nhttps://mysamay.in/race/results/...'}
            className="block w-full resize-none rounded-2xl border border-[#EBEBEB] bg-[#F5F5F5] px-4 py-3 text-sm break-all text-[#111] caret-[#FC4C02] outline-none focus-visible:border-[#111]"
          />
          <p id="result-links-help" aria-live="polite" className="mt-3 text-xs text-[#666]">
            {found.length > MOST ? `We’ll read the first ${MOST} of your ${found.length} links. Add the rest after.`
              : text.trim() && !links.length ? 'That doesn’t look like a link to a result yet.'
              : 'Add one link or many, up to 30 at a time. Works with Racetik, mysamay, iFinish, Hyrox, Yoddha, NYRR and more.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onBack} className="min-h-12 rounded-2xl border border-[#EBEBEB] bg-white px-5 text-sm font-semibold text-[#111]">
            Back
          </button>
          <button type="submit" disabled={!links.length} className="min-h-12 flex-1 rounded-2xl bg-[#111] py-4 text-sm font-semibold text-white disabled:opacity-40">
            {links.length > 1 ? `Read ${links.length} links` : 'Read link'}
          </button>
        </div>
      </form>
    )
  }

  // ── Check ──────────────────────────────────────────────────────────────────

  const finished = items.filter(i => i.state !== 'waiting' && i.state !== 'reading').length
  const savedCount = items.filter(i => i.state === 'saved').length

  return (
    <div>
      <div aria-live="polite" className="mb-4 px-1">
        <p className="text-sm font-semibold text-[#111]">
          {busy ? `Reading ${finished} of ${items.length}…`
            : savedCount && unfinished ? `${savedCount} added. ${unfinished} still ${unfinished === 1 ? 'needs' : 'need'} details.`
            : items.length === 1 ? 'Check your result' : 'Check your races'}
        </p>
        <p className="mt-0.5 text-xs text-[#666]">
          {busy ? 'Some sites take up to a minute. Keep this page open.' : 'Tap a race to change anything.'}
        </p>
      </div>

      <ul className="mb-4 flex flex-col gap-2">
        {items.map(item => (
          <ResultRow
            key={item.url}
            item={item}
            open={open === item.url}
            locked={!!saving}
            onOpen={() => setOpen(open === item.url ? '' : item.url)}
            onChange={patch => change(item.url, patch)}
          />
        ))}
      </ul>

      {error && <p role="alert" className="mb-3 px-1 text-sm text-[#C62828]">{error}</p>}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={save}
          disabled={busy || !!saving || !ready.length}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#111] py-4 text-sm font-semibold text-white disabled:opacity-40"
        >
          {saving && <Loader2 size={16} className="animate-spin" aria-hidden />}
          {saving ? `Adding ${saving.done + 1} of ${saving.of}…`
            : ready.length === 1 ? 'Add race' : ready.length ? `Add ${ready.length} races` : 'Add races'}
        </button>
        {!busy && !saving && unfinished > 0 && (
          <p className="text-center text-xs text-[#B33400]">
            {unfinished === 1 ? '1 race needs' : `${unfinished} races need`} a few details before you can add {unfinished === 1 ? 'it' : 'them'}.
          </p>
        )}
        {savedCount > 0 && !saving
          ? <button type="button" onClick={() => onAdded(saved.current)} className="min-h-12 text-sm font-semibold text-[#666]">Skip the rest</button>
          : !saving && <button type="button" onClick={() => { setItems(null); setOpen('') }} disabled={busy} className="min-h-12 text-sm font-semibold text-[#666] disabled:opacity-40">Change links</button>}
      </div>
    </div>
  )
}

function ResultRow({ item, open, locked, onOpen, onChange }: {
  item: Item; open: boolean; locked: boolean
  onOpen: () => void; onChange: (patch: Partial<Item>) => void
}) {
  const working = item.state === 'waiting' || item.state === 'reading'
  const gaps = working ? [] : missing(item)
  const fixed = working || item.already || item.state === 'saved' || locked
  const title = item.raceName || site(item.url)
  const detail = item.state === 'waiting' ? 'Waiting'
    : item.state === 'reading' ? 'Reading…'
    : item.state === 'saved' ? 'Added'
    : item.already ? 'Already on your page'
    : [item.netTime, item.distance, item.raceDate ? day(item.raceDate) : ''].filter(Boolean).join(' · ')

  // The picker only knows set distances, so anything else goes in its "Other" box
  const metres = distanceMeters(item.distance)
  const preset = SPORT_DISTANCES[item.sport].find(d => d.value !== 'Other' && (d.value === item.distance ||
    (metres > 0 && Math.abs(distanceMeters(d.value) / metres - 1) < 0.01)))

  return (
    <li className="overflow-hidden rounded-3xl border border-[#EBEBEB] bg-white">
      <div className="flex items-stretch">
        <button
          type="button"
          role="checkbox"
          aria-checked={item.on || item.state === 'saved'}
          aria-label={`Add ${title}`}
          disabled={fixed}
          onClick={() => onChange({ on: !item.on })}
          className="grid w-14 shrink-0 place-items-center outline-none focus-visible:ring-2 focus-visible:ring-[#111] focus-visible:ring-inset"
        >
          {working
            ? <Loader2 size={18} color="#B33400" className={item.state === 'reading' ? 'animate-spin' : 'opacity-30'} aria-hidden />
            : (
              <span className={`grid size-5 place-items-center rounded-md border-[1.5px] ${item.on || item.state === 'saved' ? 'border-[#111] bg-[#111]' : 'border-[#BDBDBD] bg-white'}`}>
                {(item.on || item.state === 'saved') && <Check size={13} color="white" strokeWidth={3} aria-hidden />}
              </span>
            )}
        </button>
        <button
          type="button"
          onClick={onOpen}
          disabled={fixed}
          aria-expanded={open}
          className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pr-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#111] focus-visible:ring-inset"
        >
          <span className="min-w-0 flex-1">
            <span className={`block text-sm font-semibold break-words ${fixed && item.state !== 'saved' ? 'text-[#666]' : 'text-[#111]'}`}>{title}</span>
            {detail && <span className="mt-0.5 block text-xs text-[#666]">{detail}</span>}
            {!fixed && item.on && gaps.length > 0 && (
              <span className="mt-0.5 block text-xs font-semibold text-[#B33400]">Add the {gaps.join(', ').replace(/, ([^,]*)$/, ' and $1')}</span>
            )}
          </span>
          {!fixed && <ChevronDown size={18} color="#666" className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />}
        </button>
      </div>

      {open && !fixed && (
        <div className="flex flex-col gap-4 border-t border-[#EBEBEB] p-5">
          <p className="text-xs text-[#666]">
            {item.problem && <>{item.problem} Fill it in here and we’ll keep the link with it. </>}
            <a href={item.url} target="_blank" rel="noreferrer" className="font-semibold text-[#B33400] underline">Open the result page</a>
          </p>
          <Field label="Race name" value={item.raceName} onChange={raceName => onChange({ raceName })} placeholder="e.g. Tata Mumbai Marathon 2026" />
          <div className="grid gap-4 min-[440px]:grid-cols-2 min-[440px]:gap-3">
            <Field label="Finish time" value={item.netTime} onChange={netTime => onChange({ netTime })} placeholder="H:MM:SS" />
            <Field label="Date" type="date" value={item.raceDate} onChange={raceDate => onChange({ raceDate })} optional />
          </div>
          <SportPicker value={item.sport} onChange={sport => onChange({ sport, distance: '' })} />
          <DistancePicker
            sport={item.sport}
            value={preset?.value ?? 'Other'}
            customValue={preset ? '' : item.distance}
            onSelect={v => onChange({ distance: v === 'Other' ? '' : v })}
            onCustom={distance => onChange({ distance })}
          />
        </div>
      )}
    </li>
  )
}
