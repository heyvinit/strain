import Image from 'next/image'
import { RiArrowLeftLine, RiArrowRightUpLine } from '@remixicon/react'
import { ButtonLink } from '@/components/base/buttons/button'
import type { DbRacePhoto, DbUserRace } from '@/lib/supabase'
import { raceLogo } from '@/lib/events/logo'
import { normalizeUrl } from '@/lib/links'
import { daysUntil, distanceLabel, formatDate, formatTime, raceImage } from '@/lib/races'
import CalendarButton from './CalendarButton'
import CopyButton from './CopyButton'
import RaceLogo from './RaceLogo'
import RacePhotoGallery from './RacePhotoGallery'

/** One race: the time first, then the official proof, then the details. */
export default function RaceDetail({ race, photos, backHref, backLabel, isPb, owner = false, children }: {
  race: DbUserRace
  photos: DbRacePhoto[]
  backHref: string
  backLabel: string
  isPb: boolean
  owner?: boolean
  children?: React.ReactNode
}) {
  const done = race.status === 'completed'
  const days = daysUntil(race.race_date)
  const calendarDate = !done && days !== null && days >= 0 ? race.race_date : null
  const place = [race.city, race.country].filter(Boolean).join(', ')
  const url = race.result_url ? normalizeUrl(race.result_url) : null
  const facts = [
    ['Distance', distanceLabel(race)],
    ['Pace', formatTime(race.pace)],
    ['Overall', race.overall_position],
    ['Category place', race.category_position],
    ['Category', race.category],
    ['Bib', race.bib_number],
    ['Gun time', formatTime(race.gun_time)],
    ['Timed by', race.timing_platform === 'Manual' ? null : race.timing_platform],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]))

  return (
    <div className="mx-auto max-w-[680px] px-5 pt-4 pb-16 text-text-primary">
      <ButtonLink href={backHref} variant="secondary" leadingIcon={RiArrowLeftLine} className="mb-4 h-11">{backLabel}</ButtonLink>

      <article className="relative isolate flex min-h-[380px] flex-col justify-end overflow-hidden rounded-3xl bg-neutral-900 p-5 text-white sm:min-h-[440px] sm:p-7">
        <Image src={raceImage(race)} alt="" fill priority sizes="(max-width: 720px) 100vw, 680px" className="-z-20 object-cover object-[center_30%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/40 to-black/10" />
        {isPb && <p className="mb-auto self-start rounded-full bg-accent-700 px-3 py-1 text-body-medium">Personal best</p>}
        <p className="numeral text-[68px] max-[380px]:text-[54px] sm:text-[92px]">
          {done ? formatTime(race.net_time) || 'Finished' : days === null ? 'Upcoming' : days > 0 ? `${days} ${days === 1 ? 'day' : 'days'}` : days === 0 ? 'Race day' : 'Result due'}
        </p>
        <RaceLogo src={raceLogo(race)} className="mt-4 h-14 w-24" />
        <h1 className="mt-4 text-[24px] leading-8 font-semibold tracking-tight text-balance">{race.race_name}</h1>
        <p className="text-body-2-regular text-white/80">{[formatDate(race.race_date, 'long'), place].filter(Boolean).join(' · ')}</p>
      </article>

      {(url || calendarDate) && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          {url && (
            <ButtonLink href={url} target="_blank" rel="noopener noreferrer" trailingIcon={RiArrowRightUpLine} className="h-12 sm:flex-1">
              {done ? 'Official result' : 'Event page'}
            </ButtonLink>
          )}
          {url && <CopyButton text={url} label={done ? 'Copy result link' : 'Copy link'} message="Link copied" className="h-12 sm:flex-1" />}
          {calendarDate && <CalendarButton id={race.id} name={race.race_name} date={calendarDate} place={place} className="h-12 sm:flex-1" />}
        </div>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-1 rounded-3xl bg-background-secondary-default p-1 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label} className="rounded-[20px] bg-background-primary-default px-4 py-3 shadow-card">
            <dt className="text-body-regular text-text-secondary">{label}</dt>
            <dd className="text-body-2-semibold break-words tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {(owner || photos.length > 0) && (
        <div className="mt-6"><RacePhotoGallery raceId={race.id} initialPhotos={photos} readOnly={!owner} /></div>
      )}
      {children}
    </div>
  )
}
