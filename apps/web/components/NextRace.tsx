import Image from 'next/image'
import Link from 'next/link'
import { RiArrowRightUpLine, RiPencilLine } from '@remixicon/react'
import { ButtonLink } from '@/components/base/buttons/button'
import type { DbUserRace } from '@/lib/supabase'
import { normalizeUrl } from '@/lib/links'
import { daysUntil, distanceLabel, formatDate, raceImage } from '@/lib/races'
import { raceLogo } from '@/lib/events/logo'
import CalendarButton from './CalendarButton'
import RaceLogo from './RaceLogo'

/** The countdown. Followers get the date, bib and event page; the athlete also gets an edit button. */
export default function NextRace({ race, racesPath, owner = false }: { race: DbUserRace; racesPath: string; owner?: boolean }) {
  const days = daysUntil(race.race_date)
  const place = [race.city, race.country].filter(Boolean).join(', ')
  const eventUrl = race.result_url ? normalizeUrl(race.result_url) : null
  const facts = [distanceLabel(race), place, race.bib_number && `Bib ${race.bib_number}`].filter(Boolean)

  return (
    <article className="relative isolate overflow-hidden rounded-3xl bg-neutral-900 text-white">
      <Image src={raceImage(race)} alt="" fill priority sizes="(max-width: 1024px) 100vw, 640px" className="-z-20 object-cover object-[center_35%]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/55 to-black/25" />

      <div className="flex min-h-64 flex-col justify-between gap-10 p-5">
        <div className="flex items-start justify-between gap-4">
          <p className="rounded-full bg-accent-700 px-3 py-1 text-body-medium">Next race</p>
          {days !== null && (
            <p className="text-right">
              {days > 0 ? (
                <>
                  <span className="numeral block text-[64px] max-[360px]:text-[52px]">{days}</span>
                  <span className="text-body-medium text-white/80">{days === 1 ? 'day to go' : 'days to go'}</span>
                </>
              ) : (
                <span className="numeral block text-[40px]">Race day</span>
              )}
            </p>
          )}
        </div>

        <div>
          <RaceLogo src={raceLogo(race)} className="mb-3 h-14 w-24" />
          <h2 className="text-[26px] leading-8 font-semibold tracking-tight text-balance">
            <Link href={`${racesPath}/${race.id}`} className="no-shrink rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-white">{race.race_name}</Link>
          </h2>
          <p className="mt-1 text-body-regular text-white/80">
            {race.race_date ? formatDate(race.race_date, 'long') : 'Date to be confirmed'}
          </p>
          <p className="text-body-regular text-white/80">{facts.join(' · ')}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {race.race_date && <CalendarButton id={race.id} name={race.race_name} date={race.race_date} place={place} className="h-11 border-transparent" />}
            {eventUrl && (
              <ButtonLink href={eventUrl} target="_blank" rel="noopener noreferrer" variant="secondary" trailingIcon={RiArrowRightUpLine} className="h-11 border-transparent">
                Event page
              </ButtonLink>
            )}
            {owner && (
              <ButtonLink href={`${racesPath}/${race.id}`} variant="secondary" leadingIcon={RiPencilLine} className="h-11 border-transparent">Edit</ButtonLink>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
