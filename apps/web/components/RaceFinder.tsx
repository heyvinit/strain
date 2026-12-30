'use client'

import { useState } from 'react'
import Link from 'next/link'
import { RiAddLine, RiSearchLine } from '@remixicon/react'
import type { RaceEvent } from '@/lib/events'
import { formatDate } from '@/lib/races'
import RaceLogo from './RaceLogo'

type Events = typeof import('@/lib/events')

const TRY = ['TMM', 'Comrades', 'Oceanman', 'Hyrox Delhi']

/** The app's own race search, open to visitors. The race list only loads once someone uses it. */
export default function RaceFinder({ initial }: { initial: RaceEvent[] }) {
  const [events, setEvents] = useState<Events | null>(null)
  const [query, setQuery] = useState('')

  const load = () => { if (!events) import('@/lib/events').then(setEvents) }
  const text = query.trim()
  const search = events && text ? events.searchEvents(text, 4) : null
  const results = search ? search.events : initial

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative">
        <RiSearchLine aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-text-secondary" />
        <input
          aria-label="Search races"
          value={query}
          onFocus={load}
          onChange={e => { load(); setQuery(e.target.value) }}
          placeholder="Race name, city or short form"
          autoComplete="off"
          autoCapitalize="off"
          enterKeyHint="search"
          className="h-14 w-full rounded-2xl border border-border-button-default bg-background-primary-default pr-4 pl-12 text-base text-text-primary shadow-xs outline-none placeholder:text-text-secondary focus-visible:border-neutral-950"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {TRY.map(word => (
          <button key={word} type="button" aria-pressed={query === word} onClick={() => { load(); setQuery(word) }}
            className="min-h-11 rounded-full bg-background-primary-default px-4 text-body-medium text-text-primary shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring aria-pressed:bg-neutral-950 aria-pressed:text-white">
            {word}
          </button>
        ))}
      </div>

      {/* Beside the text, hold the height of four races so the panel never jumps while typing */}
      <div className="lg:min-h-[296px]">
        {search && results.length === 0 ? (
          <p className="rounded-2xl bg-background-primary-default p-5 text-body-2-regular text-text-secondary shadow-card">
            <span className="block text-body-2-semibold text-text-primary">Not on our list yet</span>
            You can still add it by pasting its event link.
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {results.map(event => (
              <li key={event.id}>
                <Link href="/login" className="no-shrink flex min-h-[71px] items-center gap-3 rounded-2xl bg-background-primary-default p-2 pr-4 shadow-card outline-none hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-border-focus-ring">
                  <RaceLogo src={event.logo} className="h-12 w-16 border border-separator-border" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-body-2-semibold">{event.name}</span>
                    <span className="line-clamp-2 text-body-regular text-text-secondary">
                      {[event.date ? `${formatDate(event.date)} ${event.date.slice(0, 4)}${event.unconfirmed ? ', to be confirmed' : ''}` : 'Date to be announced', event.city].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <RiAddLine className="size-5 shrink-0 text-text-secondary" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p role="status" className="sr-only">{search ? `${results.length} ${results.length === 1 ? 'race' : 'races'} found` : ''}</p>
    </div>
  )
}
