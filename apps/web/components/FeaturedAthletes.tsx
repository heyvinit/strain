/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import type { FeaturedAthlete } from '@/lib/featured'
import { cx } from '@/utils/cx'
import RaceLogo from './RaceLogo'

/** Real athletes' pages in short. Swipes sideways on a phone, sits in a row on wider screens. */
export default function FeaturedAthletes({ athletes }: { athletes: FeaturedAthlete[] }) {
  return (
    <ul className={cx('flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] xl:grid xl:overflow-visible xl:pb-0', athletes.length > 3 ? 'xl:grid-cols-4' : 'xl:grid-cols-3')}>
      {athletes.map(athlete => (
        <li key={athlete.username} className="w-[84%] max-w-[360px] shrink-0 snap-start xl:w-auto xl:max-w-none">
          <Link
            href={`/${athlete.username}`}
            className="no-shrink flex h-full flex-col rounded-3xl bg-background-secondary-default p-5 outline-none transition-colors hover:bg-neutral-200/60 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span className="flex items-center gap-3">
              {athlete.avatar
                ? <img src={athlete.avatar} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-14 shrink-0 rounded-2xl object-cover" />
                : <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-[22px] font-semibold">{athlete.name[0]?.toUpperCase()}</span>}
              <span className="min-w-0 flex-1">
                <span className="block text-[18px] leading-6 font-semibold tracking-tight break-words">{athlete.name}</span>
                <span className="block truncate text-body-regular text-text-secondary">@{athlete.username}</span>
              </span>
            </span>

            {athlete.bests.length > 0 && (
              <span className="mt-8 grid grid-cols-2 gap-3">
                {athlete.bests.map(best => (
                  <span key={best.label} className="min-w-0">
                    <span className="block text-body-regular text-text-secondary">{best.label}</span>
                    <span className="numeral mt-1 block text-[28px]">{best.time}</span>
                  </span>
                ))}
              </span>
            )}

            <span className="mt-8 flex flex-1 items-end justify-between gap-3">
              <span className="flex gap-1">
                {athlete.logos.map(logo => <RaceLogo key={logo} src={logo} className="h-9 w-12 rounded-lg p-1" />)}
              </span>
              <span className="shrink-0 text-body-medium tabular-nums">{athlete.raceCount} {athlete.raceCount === 1 ? 'race' : 'races'}</span>
            </span>

            {athlete.next && (
              <span className="mt-4 block border-t border-separator-border pt-4 text-body-regular">
                <span className="text-text-secondary">Next: </span>{athlete.next.name}
                {athlete.next.date && <span className="whitespace-nowrap text-text-secondary"> · {athlete.next.date}</span>}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}
