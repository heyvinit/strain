import Link from 'next/link'
import { formatTime } from '@/lib/races'
import type { PersonalBest } from '@/lib/races'

export default function PersonalBests({ bests, racesPath }: { bests: PersonalBest[]; racesPath: string }) {
  return (
    <ul className="grid grid-cols-2 gap-1 rounded-3xl bg-background-secondary-default p-1 sm:grid-cols-3">
      {bests.map(({ key, label, race }, i) => (
        // An odd count would leave a hole in the two-column grid, so the lead PB takes the full row.
        <li key={key} className={i === 0 && bests.length % 2 === 1 ? 'col-span-2 sm:col-span-1' : undefined}>
          <Link href={`${racesPath}/${race.id}`} className="no-shrink flex h-full flex-col justify-between gap-5 rounded-[20px] bg-background-primary-default p-4 shadow-card outline-none transition-colors hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-border-focus-ring">
            <span className="text-body-medium text-text-secondary">{label}</span>
            <span>
              <span className="numeral block text-[32px] max-[360px]:text-[27px]">{formatTime(race.net_time)}</span>
              <span className="mt-2 line-clamp-2 text-body-regular text-text-secondary">
                {race.race_name}{race.race_date && ` ’${race.race_date.slice(2, 4)}`}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
