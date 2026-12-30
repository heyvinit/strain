'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Flag, Link2, Loader2, Search } from 'lucide-react'
import type { EventCategory, RaceEvent } from '@/lib/events'
import { formatDate } from '@/lib/races'
import { DistancePicker, Field, SPORT_DISTANCES, SportPicker } from './RaceFields'
import type { SportKey } from './RaceFields'
import RaceLogo from './RaceLogo'

type Events = typeof import('@/lib/events')

export interface UpcomingRace {
  raceName: string
  raceDate: string
  sport: SportKey
  distance: string
  bibNumber: string
  city: string
  country: string
  result_url: string | null
}

const CARD = 'flex flex-col gap-5 rounded-3xl border border-[#EBEBEB] bg-white p-5'
const LINK = /^(https?:\/\/|www\.)\S+$|^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i

/** Add an upcoming race: find it by name, tap a category, done. */
export default function UpcomingRaceForm({ onSave }: { onSave: (race: UpcomingRace) => Promise<void> }) {
  const [events, setEvents] = useState<Events | null>(null)
  const [query, setQuery] = useState('')
  /** The search whose full list is open. */
  const [showAll, setShowAll] = useState('')
  const [picked, setPicked] = useState<{ event: RaceEvent; fromLink: boolean } | null>(null)
  const [manual, setManual] = useState<{ raceName: string; resultUrl: string } | null>(null)
  const [reading, setReading] = useState(false)
  const [notice, setNotice] = useState('')
  const input = useRef<HTMLInputElement>(null)

  // The race list is only needed here, so it loads with this form
  useEffect(() => { import('@/lib/events').then(setEvents) }, [])

  const text = query.trim()
  const isLink = LINK.test(text)
  const search = events && text && !isLink ? events.searchEvents(text, showAll === text ? 100 : 6) : null
  const results = search ? search.events : events && !text ? events.suggestedEvents() : []
  const heading = !text ? 'Popular races' : search?.guess ? 'Did you mean' : ''

  // Few or no matches in our own list: look further afield
  const wider = search && text.length >= 4 && (search.guess || search.total < 6) ? text : ''
  const [far, setFar] = useState<{ for: string; events: RaceEvent[] }>({ for: '', events: [] })
  useEffect(() => {
    if (!wider) return
    const stop = new AbortController()
    const wait = setTimeout(async () => {
      try {
        const json = await (await fetch(`/api/event/search?q=${encodeURIComponent(wider)}`, { signal: stop.signal })).json()
        setFar({ for: wider, events: json.events ?? [] })
      } catch {
        if (!stop.signal.aborted) setFar({ for: wider, events: [] })
      }
    }, 400)
    return () => { clearTimeout(wait); stop.abort() }
  }, [wider])
  const looking = wider !== '' && far.for !== wider
  const others = wider && !looking ? far.events.filter(e => !results.some(r => r.name === e.name && r.date === e.date)) : []
  const count = results.length + others.length

  async function readLink() {
    const known = events?.eventByUrl(text)
    if (known) { setPicked({ event: known, fromLink: false }); return }
    const url = /^https?:/i.test(text) ? text : `https://${text}`
    setReading(true)
    try {
      const res = await fetch('/api/event', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }),
      })
      const json = await res.json()
      if (json.success) {
        setPicked({ event: { ...json.event, id: 'link', url, date: json.event.date || null }, fromLink: true })
      } else {
        setNotice('We couldn’t read that page. Add the details below and we’ll keep the link.')
        setManual({ raceName: '', resultUrl: url })
      }
    } catch {
      setNotice('We couldn’t open that page. Add the details below and we’ll keep the link.')
      setManual({ raceName: '', resultUrl: url })
    }
    setReading(false)
  }

  function back() {
    setPicked(null)
    setManual(null)
    setNotice('')
    setTimeout(() => input.current?.focus(), 0)
  }

  if (picked) return <PickedRace key={picked.event.id + picked.event.url} {...picked} days={events?.eventDays(picked.event) ?? []} onBack={back} onSave={onSave} />
  if (manual) return <ManualRace initial={manual} notice={notice} onBack={back} onSave={onSave} />

  return (
    <form
      onSubmit={e => {
        e.preventDefault()
        if (reading) return
        if (isLink) readLink()
        else if (text && (results[0] ?? others[0])) setPicked({ event: results[0] ?? others[0], fromLink: false })
      }}
    >
      <label htmlFor="race-search" className="mb-2 block px-1 text-sm font-semibold text-[#111]">Which race are you running?</label>
      <div className="relative">
        <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#666]" />
        <input
          id="race-search"
          ref={input}
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Race name, city or event link"
          autoComplete="off"
          autoCapitalize="off"
          enterKeyHint="search"
          className="h-14 w-full rounded-2xl border border-[#EBEBEB] bg-white pr-4 pl-11 text-base text-[#111] outline-none placeholder:text-[#666] focus-visible:border-[#111]"
        />
      </div>

      {isLink ? (
        <button type="submit" disabled={reading} className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#111] text-sm font-semibold text-white disabled:opacity-60">
          {reading ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />}
          {reading ? 'Reading the event page…' : 'Get details from this link'}
        </button>
      ) : (
        <>
          {heading && results.length > 0 && <p className="mt-6 mb-2 px-1 text-xs font-semibold text-[#666]">{heading}</p>}
          {results.length > 0 && (
            <EventList events={results} onPick={event => setPicked({ event, fromLink: false })} className={heading ? '' : 'mt-3'} />
          )}
          {search && search.total > results.length && (
            <button type="button" onClick={() => setShowAll(text)} className="mt-3 h-12 w-full rounded-2xl border border-[#EBEBEB] bg-white text-sm font-semibold text-[#111]">
              Show all {search.total} races
            </button>
          )}
          {others.length > 0 && (
            <>
              <p className="mt-6 mb-2 px-1 text-xs font-semibold text-[#666]">{results.length ? 'More races' : 'Races on RunSignup'}</p>
              <EventList events={others} onPick={event => setPicked({ event, fromLink: false })} />
            </>
          )}
          <p role="status" className="sr-only">{text && events ? `${search?.guess && results.length ? 'Did you mean: ' : ''}${count} ${count === 1 ? 'race' : 'races'} found` : ''}</p>
          {text && events && count === 0 && !looking && (
            <p className="mt-3 rounded-3xl border border-[#EBEBEB] bg-white p-5 text-sm text-[#666]">
              <span className="block font-semibold text-[#111]">We don’t have that race yet</span>
              Paste its event link above and we’ll read the details for you.
            </p>
          )}
          <button type="button" onClick={() => setManual({ raceName: text, resultUrl: '' })} className="mt-3 h-12 w-full rounded-2xl text-sm font-semibold text-[#666] hover:text-[#111]">
            Can’t find it? Type it in yourself
          </button>
        </>
      )}
    </form>
  )
}

function EventList({ events, onPick, className = '' }: { events: RaceEvent[]; onPick: (event: RaceEvent) => void; className?: string }) {
  return (
    <ul className={`flex flex-col overflow-hidden rounded-3xl border border-[#EBEBEB] bg-white p-1 ${className}`}>
      {events.map(event => (
        <li key={event.id}>
          <button
            type="button"
            onClick={() => onPick(event)}
            className="flex min-h-16 w-full items-center gap-3 rounded-[20px] px-3 py-2 text-left outline-none hover:bg-[#F5F5F5] focus-visible:bg-[#F5F5F5]"
          >
            <RaceLogo src={event.logo} className="h-12 w-16 border border-[#EBEBEB]" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold break-words text-[#111]">{event.name}</span>
              <span className="block text-xs text-[#666]">{[when(event), event.city].filter(Boolean).join(' · ')}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

const OTHER: EventCategory = { label: 'Other', value: '' }

function when({ date, end, unconfirmed }: Pick<RaceEvent, 'date' | 'end' | 'unconfirmed'>): string {
  if (!date) return 'Date to be announced'
  const year = date.slice(0, 4)
  if (unconfirmed) return `${formatDate(date)} ${year}, to be confirmed`
  return end ? `${formatDate(date)} to ${formatDate(end)} ${year}` : `${formatDate(date)} ${year}`
}

function PickedRace({ event, fromLink, days, onBack, onSave }: {
  event: RaceEvent
  /** Read from a page rather than our list, so the name and date stay editable. */
  fromLink: boolean
  days: string[]
  onBack: () => void
  onSave: (race: UpcomingRace) => Promise<void>
}) {
  const only = event.categories.length === 1 ? event.categories[0] : null
  const [name, setName] = useState(event.name)
  const [category, setCategory] = useState<EventCategory | null>(only)
  const [day, setDay] = useState('')
  const [typedDate, setTypedDate] = useState(event.date ?? '')
  const [other, setOther] = useState('')
  const [bib, setBib] = useState('')
  const { saving, error, setError, save } = useSave(onSave)

  const askDate = fromLink || !event.date || event.unconfirmed
  const date = askDate ? typedDate : category?.date ?? (day || event.date!)
  // A page may leave a distance out, so a link always allows another one
  const options = fromLink && event.categories.length > 0 ? [...event.categories, OTHER] : event.categories
  const typing = options.length === 0 || category === OTHER

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const distance = typing ? other.trim() : category?.value
    if (!name.trim()) { setError('Race name is required.'); return }
    if (!distance) { setError(typing ? 'Add your distance.' : 'Pick your category.'); return }
    const year = date.slice(0, 4)
    save({
      raceName: year && !/\b20\d\d\b/.test(name) ? `${name.trim()} ${year}` : name.trim(),
      raceDate: date, sport: event.sport, distance, bibNumber: bib.trim(),
      city: event.city, country: event.country, result_url: event.url || null,
    })
  }

  return (
    <form onSubmit={submit}>
      <BackButton onClick={onBack} />
      <div className={CARD}>
        <div className="flex items-center gap-4">
          <RaceLogo src={event.logo} className="h-20 w-28 border border-[#EBEBEB]" />
          <div className="min-w-0">
            <h2 className="text-lg leading-6 font-semibold text-balance [overflow-wrap:anywhere] text-[#111]">{event.name}</h2>
            <p className="mt-1 text-sm text-[#666]">{category?.date ? formatDate(category.date, 'long') : event.end || !event.date || event.unconfirmed ? when(event) : formatDate(event.date, 'long')}</p>
            <p className="text-sm text-[#666]">{[...new Set([event.city, event.country])].filter(Boolean).join(', ')}</p>
          </div>
        </div>

        {fromLink && (
          <>
            <p className="rounded-2xl bg-[#FFF5F2] px-4 py-3 text-sm text-[#B33400]">We read this from the event page. Check the name and date before you add it.</p>
            <Field label="Race name" value={name} onChange={setName} />
          </>
        )}
        {event.unconfirmed && <p className="rounded-2xl bg-[#FFF5F2] px-4 py-3 text-sm text-[#B33400]">We couldn’t confirm this date with the organiser. Check it before you add the race.</p>}
        {askDate && <Field label={fromLink ? 'Race date' : 'Race date, if you know it'} type="date" value={typedDate} onChange={setTypedDate} optional />}

        {options.length > 1 && (
          <Chips legend="Your category" value={category?.label ?? ''} options={options.map(c => ({ label: c.label, value: c.label }))}
            onChange={label => { setCategory(options.find(c => c.label === label)!); setError('') }} />
        )}
        {typing && <Field label="Distance" value={other} onChange={setOther} placeholder="e.g. 21K, 50K" />}

        {!askDate && days.length > 1 && !category?.date && (
          <Chips legend="Your race day" value={day} onChange={setDay}
            options={[{ label: 'Not sure yet', value: '' }, ...days.map(d => ({ label: dayLabel(d), value: d }))]} />
        )}

        <Field label="BIB number" value={bib} onChange={setBib} placeholder="Add it later if you don’t have it" optional />
      </div>
      <Submit saving={saving} error={error} />
    </form>
  )
}

function dayLabel(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })
}

function Chips({ legend, options, value, onChange }: { legend: string; options: { label: string; value: string }[]; value: string; onChange: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold text-[#666]">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(o => (
          <label key={o.value} className="flex min-h-11 cursor-pointer items-center rounded-2xl border border-[#EBEBEB] bg-[#F5F5F5] px-4 text-sm font-semibold text-[#444] has-checked:border-[#111] has-checked:bg-[#111] has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-[#111] has-focus-visible:ring-offset-2">
            <input type="radio" name={legend} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** The last resort: every field typed by hand. */
function ManualRace({ initial, notice, onBack, onSave }: {
  initial: { raceName: string; resultUrl: string }
  notice: string
  onBack: () => void
  onSave: (race: UpcomingRace) => Promise<void>
}) {
  const [sport, setSport] = useState<SportKey>('running')
  const [form, setForm] = useState({ raceDate: '', distance: SPORT_DISTANCES.running[0].value, distanceCustom: '', bibNumber: '', country: '', ...initial })
  const { saving, error, setError, save } = useSave(onSave)
  const set = (key: keyof typeof form) => (value: string) => setForm(f => ({ ...f, [key]: value }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const distance = form.distance === 'Other' ? form.distanceCustom.trim() : form.distance
    if (!form.raceName.trim()) { setError('Race name is required.'); return }
    if (!distance) { setError('Please select a distance.'); return }
    save({
      raceName: form.raceName.trim(), raceDate: form.raceDate, sport, distance, bibNumber: form.bibNumber.trim(),
      city: '', country: form.country.trim(), result_url: form.resultUrl.trim() || null,
    })
  }

  return (
    <form onSubmit={submit}>
      <BackButton onClick={onBack} />
      <div className={CARD}>
        {notice && <p role="status" className="rounded-2xl bg-[#FFF5F2] px-4 py-3 text-sm text-[#B33400]">{notice}</p>}
        <Field label="Race name" value={form.raceName} onChange={set('raceName')} placeholder="e.g. Pune Half Marathon" />
        <Field label="Race date" value={form.raceDate} onChange={set('raceDate')} type="date" optional />
        <SportPicker value={sport} onChange={s => { setSport(s); setForm(f => ({ ...f, distance: SPORT_DISTANCES[s][0].value, distanceCustom: '' })) }} />
        <DistancePicker sport={sport} value={form.distance} customValue={form.distanceCustom} onSelect={set('distance')} onCustom={set('distanceCustom')} />
        <Field label="BIB number" value={form.bibNumber} onChange={set('bibNumber')} placeholder="e.g. 4521" optional />
        <Field label="Country" value={form.country} onChange={set('country')} placeholder="e.g. India, UAE, USA" optional />
        <Field label="Event link" value={form.resultUrl} onChange={set('resultUrl')} placeholder="https://event.example.com" optional />
      </div>
      <Submit saving={saving} error={error} />
    </form>
  )
}

function useSave(onSave: (race: UpcomingRace) => Promise<void>) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  async function save(race: UpcomingRace) {
    setSaving(true)
    setError('')
    try {
      await onSave(race)
    } catch {
      setError('We couldn’t save your race. Please try again.')
      setSaving(false)
    }
  }
  return { saving, error, setError, save }
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mb-2 flex h-11 items-center gap-2 px-1 text-sm font-semibold text-[#666] hover:text-[#111]">
      <ArrowLeft size={16} aria-hidden /> Search again
    </button>
  )
}

function Submit({ saving, error }: { saving: boolean; error: string }) {
  return (
    <>
      {error && <p role="alert" className="mt-3 px-1 text-sm text-[#C81E1E]">{error}</p>}
      <button type="submit" disabled={saving} className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#111] text-sm font-semibold text-white disabled:opacity-50">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Flag size={16} aria-hidden />}
        Add race
      </button>
    </>
  )
}
