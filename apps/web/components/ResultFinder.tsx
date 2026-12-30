'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronRight, ExternalLink, Loader2, Search } from 'lucide-react'
import type { Match, PastRace } from '@/lib/results/finder'
import type { DbUserRace } from '@/lib/supabase'
import { sameLink } from './ResultLinks'
import RaceLogo from './RaceLogo'

const day = (iso: string) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const site = (url: string) => new URL(url).hostname.replace(/^www\./, '')

const PRIMARY = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#111] px-5 text-sm font-semibold text-white disabled:opacity-40'
const PLAIN = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#EBEBEB] bg-white px-5 text-sm font-semibold text-[#111]'
const INPUT = 'h-14 w-full rounded-2xl border border-[#EBEBEB] bg-white text-base text-[#111] outline-none placeholder:text-[#666] focus-visible:border-[#111]'

async function ask(body: object): Promise<{ query: string; matches: Match[]; more: boolean }> {
  const res = await fetch('/api/results', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const json = await res.json()
  if (!json.success) throw new Error()
  return json
}

interface Props {
  onBack: () => void
  onPaste: () => void
  onManual: (race: { name: string; date?: string; sport?: PastRace['sport'] }) => void
  onAdded: (races: DbUserRace[]) => void
}

/** Find a past race by name, then the athlete's own result in it. */
export default function ResultFinder({ onBack, onPaste, onManual, onAdded }: Props) {
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<{ for: string; races: PastRace[]; failed?: boolean } | null>(null)
  const [picked, setPicked] = useState<PastRace | null>(null)
  const text = query.trim()

  useEffect(() => {
    if (text.length < 2) return
    const stop = new AbortController()
    const wait = setTimeout(async () => {
      try {
        const res = await fetch(`/api/results?q=${encodeURIComponent(text)}`, { signal: stop.signal })
        const json = await res.json()
        setFound({ for: text, races: json.races ?? [], failed: !json.success })
      } catch {
        if (!stop.signal.aborted) setFound({ for: text, races: [], failed: true })
      }
    }, 350)
    return () => { clearTimeout(wait); stop.abort() }
  }, [text])

  if (picked?.source) return <MyResult race={picked} onBack={() => setPicked(null)} onPaste={onPaste} onAdded={onAdded} />
  if (picked) return <TheirSite race={picked} onBack={() => setPicked(null)} onPaste={onPaste} onManual={onManual} />

  const typing = text.length >= 2
  const searching = typing && found?.for !== text
  // Keep the last list up while the next one loads, so it doesn't flicker
  const races = typing ? found?.races ?? [] : []

  return (
    <div>
      <Back onClick={onBack} />
      <label htmlFor="result-race" className="mb-2 block px-1 text-sm font-semibold text-[#111]">Which race did you do?</label>
      <div className="relative">
        <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#666]" />
        <input
          id="result-race" value={query} onChange={e => setQuery(e.target.value)} autoFocus
          placeholder="Race name and year" autoComplete="off" autoCapitalize="off" enterKeyHint="search"
          className={`${INPUT} pr-11 pl-11`}
        />
        {searching && <Loader2 size={18} aria-hidden className="absolute top-[19px] right-4 animate-spin text-[#666]" />}
      </div>

      {races.length > 0 && (
        <ul className="mt-3 flex flex-col overflow-hidden rounded-3xl border border-[#EBEBEB] bg-white p-1">
          {races.map(race => (
            <li key={`${race.source}${race.id}`}>
              <button type="button" onClick={() => setPicked(race)}
                className="flex min-h-16 w-full items-center gap-3 rounded-[20px] px-3 py-2 text-left outline-none hover:bg-[#F5F5F5] focus-visible:bg-[#F5F5F5]">
                <RaceLogo src={race.logo} className="h-12 w-16 shrink-0 border border-[#EBEBEB]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold break-words text-[#111]">{race.name}</span>
                  <span className="block text-xs text-[#666]">
                    {race.source ? [race.date ? day(race.date) : race.when, race.city].filter(Boolean).join(' · ') : race.url ? `Results on ${site(race.url)}` : [race.date && day(race.date), race.city].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <ChevronRight size={16} color="#666" className="shrink-0" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="sr-only">{typing && !searching ? `${races.length} ${races.length === 1 ? 'race' : 'races'} found` : ''}</p>

      {!typing && (
        <p className="mt-3 px-1 text-xs text-[#666]">
          We can look you up in most big Indian races since 2025, New York (NYRR) races and The Yoddha Race. For others, we’ll take you to the results page.
        </p>
      )}
      {typing && !searching && races.length === 0 && (
        <p className="mt-3 rounded-3xl border border-[#EBEBEB] bg-white p-5 text-sm text-[#666]">
          <span className="block font-semibold text-[#111]">{found?.failed ? 'The search didn’t work' : 'We don’t have that race yet'}</span>
          {found?.failed ? 'Check your connection and try again, or add it another way.' : 'You can still add it with your result link.'}
        </p>
      )}
      {typing && !searching && (
        <div className="mt-3 flex flex-col gap-2">
          <button type="button" onClick={onPaste} className={PLAIN}>Paste my result link</button>
          <button type="button" onClick={() => onManual({ name: text })} className="min-h-12 text-sm font-semibold text-[#666]">Type it in myself</button>
        </div>
      )}
    </div>
  )
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mb-3 flex min-h-11 items-center gap-1.5 px-1 text-sm font-semibold text-[#666]">
      <ArrowLeft size={16} aria-hidden /> Back
    </button>
  )
}

function RaceCard({ race }: { race: PastRace }) {
  return (
    <div className="mb-4 flex items-center gap-4 rounded-3xl border border-[#EBEBEB] bg-white p-4">
      <RaceLogo src={race.logo} className="h-14 w-20 shrink-0 border border-[#EBEBEB]" />
      <div className="min-w-0">
        <h2 className="text-base leading-5 font-semibold text-balance text-[#111]">{race.name}</h2>
        <p className="mt-1 text-xs text-[#666]">{[race.date ? day(race.date) : race.when, race.city].filter(Boolean).join(' · ')}</p>
      </div>
    </div>
  )
}

/** Results we can't search: open the page with the results search and bring the link back. */
function TheirSite({ race, onBack, onPaste, onManual }: { race: PastRace } & Pick<Props, 'onBack' | 'onPaste' | 'onManual'>) {
  return (
    <div>
      <Back onClick={onBack} />
      <RaceCard race={race} />
      {race.url ? (
        <ol className="mb-4 flex list-decimal flex-col gap-1 pl-6 text-sm text-[#666]">
          <li>Look up your name or bib on {site(race.url)}.</li>
          <li>Open your result and copy its link.</li>
          <li>Come back and paste it here.</li>
        </ol>
      ) : (
        <p className="mb-4 px-1 text-sm text-[#666]">{race.sport === 'ocr'
          ? 'This race only publishes its fastest finishers. Add yours here. You don’t need a time.'
          : 'We don’t know of an online results page for this race. If you have a link to your result, paste it. If not, type it in.'}</p>
      )}
      <div className="flex flex-col gap-2">
        {race.url && <a href={race.url} target="_blank" rel="noreferrer" className={PRIMARY}>Find my result <ExternalLink size={15} aria-hidden /></a>}
        {!race.url && <button type="button" onClick={() => onManual(race)} className={PRIMARY}>Add my race</button>}
        <button type="button" onClick={onPaste} className={PLAIN}>Paste my result link</button>
        {race.years && <a href={race.years} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center gap-1.5 text-sm font-semibold text-[#666]">Results from other years <ExternalLink size={14} aria-hidden /></a>}
        {race.url && <button type="button" onClick={() => onManual(race)} className="min-h-12 text-sm font-semibold text-[#666]">Type it in myself</button>}
      </div>
    </div>
  )
}

const about = ({ data }: Match) => [data.distance, data.bibNumber && `Bib ${data.bibNumber}`, data.category].filter(Boolean).join(' · ')

function MyResult({ race, onBack, onPaste, onAdded }: { race: PastRace } & Pick<Props, 'onBack' | 'onPaste' | 'onAdded'>) {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<'searching' | 'done' | 'failed'>('searching')
  const [result, setResult] = useState<{ query: string; matches: Match[]; more: boolean }>({ query: '', matches: [], more: false })
  const [mine, setMine] = useState<Set<string>>(new Set())
  /** The same runner's other races, to add in one go. */
  const [others, setOthers] = useState<{ matches: Match[]; on: Set<string> } | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const saved = useRef<DbUserRace[]>([])
  const latest = useRef(0)

  async function look(wanted: string) {
    const turn = ++latest.current
    setState('searching')
    try {
      const next = await ask({ source: race.source, id: race.id, query: wanted })
      if (turn !== latest.current) return
      setResult(next)
      setState('done')
    } catch {
      if (turn === latest.current) setState('failed')
    }
  }

  useEffect(() => {
    // The first look uses the name on their account
    const added = fetch('/api/races').then(r => r.json())
      .then(json => setMine(new Set((json.races ?? []).flatMap((r: DbUserRace) => (r.result_url ? [sameLink(r.result_url)] : [])))))
      .catch(() => {})
    ask({ source: race.source, id: race.id }).then(async first => {
      // Know what's already on their page before offering to add anything
      await added
      if (latest.current) return
      setResult(first)
      setQuery(q => q || first.query)
      setState('done')
    }).catch(() => { if (!latest.current) setState('failed') })
  }, [race.source, race.id])

  async function save(matches: Match[]) {
    setError('')
    for (const [n, match] of matches.entries()) {
      setBusy(matches.length > 1 ? `Adding ${n + 1} of ${matches.length}…` : 'Adding…')
      try {
        const res = await fetch('/api/passport/add', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...match.data, result_url: match.url, status: 'completed' }),
        })
        const json = await res.json()
        if (!json.success) throw new Error()
        saved.current.push(json.race)
        setMine(m => new Set(m).add(sameLink(match.url)))
      } catch {
        setBusy('')
        setError(n ? `${n} added, then something went wrong. Please try the rest again.` : 'That didn’t save. Please try again.')
        return
      }
    }
    onAdded(saved.current)
  }

  async function confirm(match: Match) {
    if (match.runner) {
      setBusy('Checking your other races…')
      const more = await ask({ runner: match.runner, name: match.data.runnerName }).catch(() => null)
      const rest = more?.matches.filter(m => sameLink(m.url) !== sameLink(match.url)) ?? []
      if (rest.some(m => !mine.has(sameLink(m.url)))) {
        const all = [match, ...rest]
        setOthers({ matches: all, on: new Set(all.map(m => m.url).filter(u => !mine.has(sameLink(u)))) })
        setBusy('')
        window.scrollTo(0, 0)
        return
      }
    }
    save([match])
  }

  if (others) {
    const chosen = others.matches.filter(m => others.on.has(m.url) && !mine.has(sameLink(m.url)))
    return (
      <div>
        <Back onClick={() => { setOthers(null); setError('') }} />
        <h2 className="px-1 text-sm font-semibold text-[#111]">We found your other NYRR races too</h2>
        <p className="mt-0.5 mb-4 px-1 text-xs text-[#666]">Untick any you don’t want on your page.</p>
        <ul className="mb-4 flex flex-col gap-2">
          {others.matches.map(m => {
            const already = mine.has(sameLink(m.url))
            const on = already || others.on.has(m.url)
            return (
              <li key={m.url}>
                <label className={`flex min-h-16 items-center gap-4 rounded-3xl border border-[#EBEBEB] bg-white px-4 py-3 has-focus-visible:ring-2 has-focus-visible:ring-[#111] ${already ? '' : 'cursor-pointer'}`}>
                  <input type="checkbox" className="sr-only" checked={on} disabled={already || !!busy}
                    onChange={() => setOthers(o => {
                      if (!o) return o
                      const next = new Set(o.on)
                      if (!next.delete(m.url)) next.add(m.url)
                      return { ...o, on: next }
                    })} />
                  <span className={`grid size-5 shrink-0 place-items-center rounded-md border-[1.5px] ${on ? 'border-[#111] bg-[#111]' : 'border-[#BDBDBD] bg-white'} ${already ? 'opacity-30' : ''}`}>
                    {on && <Check size={13} color="white" strokeWidth={3} aria-hidden />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold break-words text-[#111]">{m.data.raceName}</span>
                    <span className="block text-xs text-[#666]">{already ? 'Already on your page' : [m.data.netTime, m.data.distance, day(m.data.raceDate)].filter(Boolean).join(' · ')}</span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
        {error && <p role="alert" className="mb-3 px-1 text-sm text-[#C62828]">{error}</p>}
        <button type="button" disabled={!chosen.length || !!busy} onClick={() => save(chosen)} className={PRIMARY}>
          {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
          {busy || `Add ${chosen.length} ${chosen.length === 1 ? 'race' : 'races'}`}
        </button>
      </div>
    )
  }

  const { matches, more } = result
  return (
    <div>
      <Back onClick={onBack} />
      <RaceCard race={race} />

      <form className="mb-4" onSubmit={e => {
        e.preventDefault()
        if (query.trim()) look(query.trim())
      }}>
        <label htmlFor="result-name" className="mb-2 block px-1 text-sm font-semibold text-[#111]">Your name or bib number</label>
        <div className="flex gap-2">
          <input id="result-name" value={query} onChange={e => setQuery(e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false}
            enterKeyHint="search" placeholder={state === 'searching' ? 'Using the name on your account' : 'As you entered the race'} className={`${INPUT} min-w-0 flex-1 px-4`} />
          <button type="submit" aria-label="Search" disabled={!query.trim() || state === 'searching'} className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#111] text-white disabled:opacity-40">
            <Search size={18} aria-hidden />
          </button>
        </div>
      </form>

      <div aria-live="polite">
        {state === 'searching' && (
          <p className="flex items-center justify-center gap-2 rounded-3xl border border-[#EBEBEB] bg-white p-8 text-sm text-[#666]">
            <Loader2 size={16} className="animate-spin" aria-hidden /> Looking for you…
          </p>
        )}
        {state === 'failed' && (
          <p className="rounded-3xl border border-[#EBEBEB] bg-white p-5 text-sm text-[#666]">
            <span className="block font-semibold text-[#111]">The results site didn’t answer</span>
            Search again in a moment, or paste your result link.
          </p>
        )}
        {state === 'done' && matches.length === 0 && (
          <p className="rounded-3xl border border-[#EBEBEB] bg-white p-5 text-sm text-[#666]">
            <span className="block font-semibold break-words text-[#111]">No result for “{result.query}”</span>
            Try your bib number, or the exact name you entered the race with.
          </p>
        )}
        {state === 'done' && matches.length > 0 && (
          <p className="mb-2 px-1 text-xs font-semibold text-[#666]">
            {matches.length === 1 ? 'Is this you?' : more ? `Here are the first ${matches.length}. Not there? Search your bib number.` : `${matches.length} people match. Which one is you?`}
          </p>
        )}
      </div>

      {state === 'done' && matches.length > 0 && (
        <ul className="flex flex-col gap-2">
          {matches.map(m => {
            const already = mine.has(sameLink(m.url))
            return (
              <li key={m.url} className="flex items-center gap-3 rounded-3xl border border-[#EBEBEB] bg-white py-3 pr-3 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold break-words text-[#111]">{m.data.runnerName}</p>
                  <p className="text-sm text-[#111] tabular-nums">{m.data.netTime}</p>
                  <p className="text-xs text-[#666]">{about(m)}</p>
                </div>
                {already
                  ? <span className="shrink-0 px-2 text-xs font-semibold text-[#666]">Already added</span>
                  : <button type="button" disabled={!!busy} onClick={() => confirm(m)} aria-label={`That’s me: ${m.data.runnerName}, ${m.data.netTime}`}
                      className="min-h-11 shrink-0 rounded-2xl bg-[#111] px-4 text-sm font-semibold text-white disabled:opacity-40">That’s me</button>}
              </li>
            )
          })}
        </ul>
      )}
      {busy && <p role="status" className="mt-3 flex items-center justify-center gap-2 text-sm text-[#666]"><Loader2 size={16} className="animate-spin" aria-hidden /> {busy}</p>}
      {error && <p role="alert" className="mt-3 px-1 text-sm text-[#C62828]">{error}</p>}
      {state !== 'searching' && !busy && <button type="button" onClick={onPaste} className="mt-3 min-h-12 w-full text-sm font-semibold text-[#666]">Paste my result link instead</button>}
    </div>
  )
}
