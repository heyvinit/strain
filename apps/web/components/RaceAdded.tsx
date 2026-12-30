'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { CheckCircle2, Plus } from 'lucide-react'
import RaceLogo from '@/components/RaceLogo'
import { raceLogo } from '@/lib/events/logo'
import type { DbUserRace } from '@/lib/supabase'

export interface Added {
  /** Missing when races came in as a batch. */
  race?: Pick<DbUserRace, 'id' | 'race_name' | 'sport'>
  detail?: string
  count: number
}

/** Shown once a race is saved: add the next one, or go and see it. */
export default function RaceAdded({ added, onAgain }: { added: Added; onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus()
  }, [])
  const { race } = added
  const logo = race && raceLogo(race)

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-[400px] flex-col items-center justify-center px-5 py-6 text-center">
      <CheckCircle2 size={44} color="#B33400" aria-hidden />
      <h1 ref={heading} tabIndex={-1} className="mt-4 text-xl font-semibold text-[#111] outline-none">
        {added.count > 1 ? `${added.count} races added` : 'Race added'}
      </h1>
      {race && (
        <div className="mt-6 flex w-full items-center gap-4 rounded-3xl border border-[#EBEBEB] bg-white p-4 text-left">
          {logo && <RaceLogo src={logo} className="h-14 w-20 border border-[#EBEBEB]" />}
          <div className="min-w-0">
            <p className="text-sm font-semibold break-words text-[#111]">{race.race_name}</p>
            {added.detail && <p className="mt-0.5 text-xs text-[#666]">{added.detail}</p>}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={onAgain}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#111] py-4 text-sm font-semibold text-white"
      >
        <Plus size={16} aria-hidden /> Add another race
      </button>
      <Link
        href={race ? `/dashboard/races/${race.id}` : '/dashboard'}
        className="mt-3 w-full rounded-2xl border border-[#EBEBEB] bg-white py-4 text-sm font-semibold text-[#111]"
      >
        {race ? 'View race' : 'View my races'}
      </Link>
    </div>
  )
}
