/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { RiArrowLeftLine, RiMapPinLine } from '@remixicon/react'
import { ButtonLink } from '@/components/base/buttons/button'
import type { DbUser, DbUserRace } from '@/lib/supabase'
import { raceLogo } from '@/lib/events/logo'
import { parseLinks, socialKind } from '@/lib/links'
import { toRaceRows } from '@/lib/race-rows'
import { daysUntil, distanceLabel, formatDate, personalBests, sortRaces } from '@/lib/races'
import { cx } from '@/utils/cx'
import { computePassportStats, passportUser } from './PassportCard'
import NextRace from './NextRace'
import PassportPeek from './PassportPeek'
import PassportFlip from './PassportFlip'
import PersonalBests from './PersonalBests'
import { LinkButtons, SocialIcons } from './ProfileLinks'
import RaceList from './RaceList'
import RaceLogo from './RaceLogo'
import ShareDialog from './ShareDialog'

/**
 * The public page behind an athlete's bio link. In order of what a visitor
 * wants: who this is, what is next, how fast, where else to go, every result.
 */
export default function AthletePage({ user, races, qrSvg, basePath, backHref, phone = false }: {
  user: DbUser
  races: DbUserRace[]
  qrSvg: string
  basePath: string
  backHref?: string
  /** Keep the one-column phone layout at any screen width (landing page preview). */
  phone?: boolean
}) {
  const racesPath = `${basePath}/races`
  const name = user.name ?? user.username
  const links = parseLinks(user.links)
  const { upcoming } = sortRaces(races)
  const [next, ...later] = upcoming
  const bests = personalBests(races)
  const rows = toRaceRows(races, racesPath)
  const otherLinks = links.filter(l => !socialKind(l.url))
  const home = [user.city, user.country].filter(Boolean).join(', ')

  return (
    <div className="min-h-dvh bg-background-full text-text-primary">
      <header className="mx-auto flex max-w-[1080px] items-center justify-between px-5 py-4">
        {backHref ? (
          <ButtonLink href={backHref} variant="secondary" leadingIcon={RiArrowLeftLine} className="h-11">Dashboard</ButtonLink>
        ) : (
          <Link href="/" aria-label="myrace home" className="flex min-h-11 items-center"><img src="/myrace-logo.svg" alt="" className="h-5 w-auto" /></Link>
        )}
        <ShareDialog username={user.username} qrSvg={qrSvg} iconOnly className="size-11" />
      </header>

      <main className={cx('mx-auto grid max-w-[1080px] gap-10 px-5 pt-4 pb-16', !phone && 'lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-16 lg:pt-10')}>
        <section className={cx('flex flex-col gap-6', !phone && 'lg:sticky lg:top-10 lg:self-start')}>
          <div className={cx('flex items-center gap-4', !phone && 'lg:flex-col lg:items-start')}>
            {user.avatar_url
              ? <img src={user.avatar_url} alt="" referrerPolicy="no-referrer" className="size-20 shrink-0 rounded-3xl object-cover lg:size-24" />
              : <span aria-hidden className="grid size-20 shrink-0 place-items-center rounded-3xl bg-background-secondary-default text-[32px] font-semibold lg:size-24">{name[0]?.toUpperCase()}</span>}
            <div className="min-w-0">
              <h1 className="text-[28px] leading-8 font-semibold tracking-tight text-balance break-words lg:text-[34px] lg:leading-10">{name}</h1>
              <p className="mt-1 text-body-2-regular text-text-secondary">@{user.username}{user.club_name && ` · ${user.club_name}`}</p>
            </div>
          </div>

          {(user.bio || home) && (
            <div className="flex flex-col gap-2">
              {user.bio && <p className="max-w-[44ch] text-body-2-regular text-pretty">{user.bio}</p>}
              {home && <p className="flex items-center gap-1 text-body-regular text-text-secondary"><RiMapPinLine className="size-4" aria-hidden />{home}</p>}
            </div>
          )}

          <SocialIcons links={links} />
          {rows.length > 0 && (
            <div className={cx(!phone && 'lg:hidden')}>
              <PassportPeek user={passportUser(user)} stats={computePassportStats(races)} username={user.username} qrSvg={qrSvg} />
            </div>
          )}
          {!phone && <div className="hidden lg:block"><PassportFlip user={passportUser(user)} stats={computePassportStats(races)} username={user.username} qrSvg={qrSvg} /></div>}
        </section>

        <div className="flex min-w-0 flex-col gap-10">
          {next && (
            <section className="flex flex-col gap-2">
              <NextRace race={next} racesPath={racesPath} />
              <UpcomingRows races={later} racesPath={racesPath} />
            </section>
          )}

          {bests.length > 0 && <Section title="Personal bests"><PersonalBests bests={bests} racesPath={racesPath} /></Section>}
          {otherLinks.length > 0 && <Section title="Links"><LinkButtons links={otherLinks} /></Section>}
          {rows.length > 0 && <Section title="Results" count={rows.length}><RaceList rows={rows} /></Section>}

          {!next && rows.length === 0 && (
            <p className="rounded-3xl bg-background-secondary-default px-5 py-12 text-center text-body-2-regular text-text-secondary">
              {name} hasn’t added a race yet.
            </p>
          )}

          <footer className="flex flex-col items-center gap-3 border-t border-separator-border pt-8 text-center">
            <p className="text-body-regular text-text-secondary">Race too? Put your results behind one link.</p>
            <ButtonLink href="/" className="h-11 px-4">Create your page</ButtonLink>
          </footer>
        </div>
      </main>
    </div>
  )
}

export function Section({ title, count, action, children }: { title: string; count?: number; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-[20px] leading-7 font-semibold tracking-tight">
          {title}{count !== undefined && <span className="ml-2 font-normal text-text-secondary tabular-nums">{count}</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Races after the next one, as quiet rows under the countdown. */
export function UpcomingRows({ races, racesPath }: { races: DbUserRace[]; racesPath: string }) {
  if (races.length === 0) return null
  return (
    <ul className="flex flex-col gap-1 rounded-2xl bg-background-secondary-default p-1">
      {races.map(race => {
        const days = daysUntil(race.race_date)
        return (
          <li key={race.id}>
            <Link href={`${racesPath}/${race.id}`} className="no-shrink flex min-h-14 items-center justify-between gap-4 rounded-xl bg-background-primary-default px-4 py-2 shadow-card outline-none transition-colors hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-border-focus-ring">
              <RaceLogo src={raceLogo(race)} className="h-10 w-14 border border-separator-border p-1" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-body-semibold">{race.race_name}</span>
                <span className="line-clamp-2 text-body-regular text-text-secondary">{[distanceLabel(race), formatDate(race.race_date), race.city].filter(Boolean).join(' · ')}</span>
              </span>
              {days !== null && <span className="shrink-0 text-body-medium text-text-secondary tabular-nums">{days} days</span>}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
