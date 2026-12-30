'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { RiAddLine, RiArrowRightUpLine, RiSearchLine } from '@remixicon/react'
import { Button } from '@/components/base/buttons/button'
import { Chip } from '@/components/base/badges/chip'
import { Input } from '@/components/base/input/input'
import { SegmentedControl, SegmentedControlItem } from '@/components/base/segmented-control/segmented-control'
import type { RaceRow } from '@/lib/race-rows'
import CopyButton from './CopyButton'

const PAGE = 8

/**
 * Every finished race. Visitors get the official result one tap away; the
 * athlete gets search and a copy button, for forms that ask for proof of time.
 */
export default function RaceList({ rows, owner = false }: { rows: RaceRow[]; owner?: boolean }) {
  const [sport, setSport] = useState('all')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)

  const sports = useMemo(() => [...new Map(rows.map(r => [r.sport, r.sportLabel]))], [rows])
  // A handful of races needs no filter
  const filterable = sports.length > 1 && rows.length > 4
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = rows.filter(r =>
    (sport === 'all' || r.sport === sport) && words.every(w => r.searchText.includes(w)))
  const visible = expanded || words.length > 0 ? matches : matches.slice(0, PAGE)

  const years = new Map<string, RaceRow[]>()
  for (const row of visible) years.set(row.year, [...(years.get(row.year) ?? []), row])

  return (
    <div>
      {(filterable || (owner && rows.length > 4)) && (
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          {owner && rows.length > 4 && (
            <Input
              aria-label="Search races"
              placeholder="Search by race, city or distance"
              leadingIcon={RiSearchLine}
              value={query}
              onChange={setQuery}
              className="w-full sm:flex-1"
            />
          )}
          {filterable && (
            <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none]">
              <SegmentedControl
                aria-label="Filter by sport"
                selectedKeys={[sport]}
                onSelectionChange={keys => { setSport(String([...keys][0])); setExpanded(false) }}
              >
                <SegmentedControlItem id="all" className="min-h-11 px-3">All</SegmentedControlItem>
                {sports.map(([id, label]) => <SegmentedControlItem key={id} id={id} className="min-h-11 px-3">{label}</SegmentedControlItem>)}
              </SegmentedControl>
            </div>
          )}
        </div>
      )}

      {matches.length === 0 && (
        <p className="rounded-2xl bg-background-secondary-default px-4 py-8 text-center text-body-regular text-text-secondary">
          No races match “{query}”.
        </p>
      )}

      {[...years].map(([year, group]) => (
        <section key={year} className="mb-4">
          <h3 className="px-1 pb-2 text-body-medium text-text-secondary">{year}</h3>
          <ul className="flex flex-col gap-1 rounded-2xl bg-background-secondary-default p-1">
            {group.map(row => <Row key={row.id} row={row} owner={owner} />)}
          </ul>
        </section>
      ))}

      {matches.length > visible.length && (
        <Button variant="secondary" className="h-11 w-full" onClick={() => setExpanded(true)}>
          {`Show all ${matches.length} races`}
        </Button>
      )}
    </div>
  )
}

function Row({ row, owner }: { row: RaceRow; owner: boolean }) {
  return (
    <li className="group relative flex items-center gap-3 rounded-xl bg-background-primary-default p-2 shadow-card transition-colors hover:bg-neutral-50">
      <span className="relative h-14 w-11 shrink-0 max-[350px]:hidden overflow-hidden rounded-lg bg-background-tertiary-default">
        <Image src={row.image} alt="" fill sizes="44px" className="object-cover" />
      </span>

      <div className="min-w-0 flex-1">
        <Link href={row.href} className="no-shrink line-clamp-2 rounded-xl text-body-semibold text-text-primary outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-border-focus-ring">
          {row.name}
        </Link>
        <p className="line-clamp-2 text-body-regular text-text-secondary">{row.meta}</p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        {row.time && <span className="numeral text-[17px] text-text-primary">{row.time}</span>}
        {row.isPb && <Chip variant="caption" color="orange" className="py-0">PB</Chip>}
      </div>

      {/* Sits above the row's stretched link. */}
      <div className="relative z-10 flex w-11 shrink-0 justify-center">
        {owner && row.resultUrl && (
          <CopyButton iconOnly text={row.resultUrl} label={`Copy official result link for ${row.name}`} message="Result link copied" className="size-11" />
        )}
        {owner && !row.resultUrl && (
          <Link href={row.href} aria-label={`Add a result link to ${row.name}`} title="Add result link" className="grid size-11 place-items-center rounded-2lg border border-dashed border-border-button-hover text-text-secondary">
            <RiAddLine className="size-5" aria-hidden />
          </Link>
        )}
        {!owner && row.resultUrl && (
          <a href={row.resultUrl} target="_blank" rel="noopener noreferrer" aria-label={`Official result for ${row.name}`} title="Official result" className="grid size-11 place-items-center rounded-2lg text-text-secondary hover:bg-background-secondary-default hover:text-text-primary">
            <RiArrowRightUpLine className="size-5" aria-hidden />
          </a>
        )}
      </div>
    </li>
  )
}
