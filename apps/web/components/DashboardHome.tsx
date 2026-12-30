/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { RiAddLine, RiArrowRightLine, RiEyeLine, RiPaletteLine } from '@remixicon/react'
import { ButtonLink } from '@/components/base/buttons/button'
import type { DbUser, DbUserRace } from '@/lib/supabase'
import { parseLinks } from '@/lib/links'
import { toRaceRows } from '@/lib/race-rows'
import { formatDate, personalBests, sortRaces } from '@/lib/races'
import { Section, UpcomingRows } from './AthletePage'
import CopyButton from './CopyButton'
import EmailPrompt from './EmailPrompt'
import NextRace from './NextRace'
import { computePassportStats, passportUser } from './PassportCard'
import PassportFlip from './PassportFlip'
import PassportPeek from './PassportPeek'
import PersonalBests from './PersonalBests'
import RaceList from './RaceList'
import ShareDialog from './ShareDialog'

/** The athlete's own side: their link, what is next, and every result ready to copy. */
export default function DashboardHome({ user, races, qrSvg, racesPath, publicHref }: {
  user: DbUser
  races: DbUserRace[]
  qrSvg: string
  racesPath: string
  publicHref: string
}) {
  const { upcoming, awaitingResult } = sortRaces(races)
  const [next, ...later] = upcoming
  const rows = toRaceRows(races, racesPath)
  const bests = personalBests(races)
  const firstName = user.name?.split(' ')[0] ?? user.username
  const withoutProof = rows.filter(r => !r.resultUrl).length

  const setup = [
    { done: races.length > 0, label: 'Add a race', href: '/dashboard/add' },
    { done: Boolean(user.bio), label: 'Write a short bio', href: '/dashboard/profile' },
    { done: parseLinks(user.links).length > 0, label: 'Add your Instagram, Strava or coaching link', href: '/dashboard/profile' },
  ].filter(step => !step.done)

  return (
    <div className="mx-auto grid max-w-[1080px] gap-8 px-5 pt-6 text-text-primary lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-16 lg:pt-10">
      <aside className="flex flex-col gap-6 lg:sticky lg:top-10 lg:self-start">
        <img src="/myrace-logo.svg" alt="myrace" className="h-5 w-auto self-start" />
        <h1 className="text-[28px] leading-8 font-semibold tracking-tight">Hi {firstName}</h1>

        <div className="rounded-3xl bg-background-secondary-default p-1">
          <div className="flex items-center gap-2 rounded-[20px] bg-background-primary-default py-2 pr-2 pl-4 shadow-card">
            <p className="min-w-0 flex-1 truncate text-body-2-medium"><span className="text-text-secondary">myrace.fyi/</span>{user.username}</p>
            <CopyButton iconOnly text={`https://myrace.fyi/${user.username}`} label="Copy your link" message="Link copied. Paste it in your bio." className="size-11" />
          </div>
          <div className="grid grid-cols-2 gap-1 pt-1">
            <ButtonLink href={publicHref} variant="secondary" leadingIcon={RiEyeLine} className="h-11 rounded-[20px]">View page</ButtonLink>
            <ShareDialog username={user.username} qrSvg={qrSvg} className="h-11 rounded-[20px]" />
          </div>
        </div>

        {rows.length > 0 && (
          <div className="lg:hidden">
            <PassportPeek user={passportUser(user)} stats={computePassportStats(races)} username={user.username} qrSvg={qrSvg}>
              <ChangeStyle />
            </PassportPeek>
          </div>
        )}

        {!user.email && <EmailPrompt userId={user.id} />}

        {setup.length > 0 && (
          <div>
            <h2 className="mb-2 text-body-medium text-text-secondary">Finish your page</h2>
            <ul className="flex flex-col divide-y divide-separator-border border-y border-separator-border">
              {setup.map(step => (
                <li key={step.label}>
                  <Link href={step.href} className="flex min-h-12 items-center justify-between gap-3 text-body-medium">
                    {step.label}<RiArrowRightLine className="size-5 shrink-0 text-text-secondary" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="hidden lg:block"><Passport user={user} races={races} qrSvg={qrSvg} /></div>
      </aside>

      <div className="flex min-w-0 flex-col gap-10">
        {awaitingResult.length > 0 && (
          <ul className="flex flex-col gap-2">
            {awaitingResult.map(race => (
              <li key={race.id}>
                <Link href={`${racesPath}/${race.id}`} className="flex min-h-16 items-center justify-between gap-4 rounded-2xl bg-accent-50 px-4 py-3 text-accent-900">
                  <span className="min-w-0">
                    <span className="block text-body-semibold">How did {race.race_name} go?</span>
                    <span className="block text-body-regular">You raced on {formatDate(race.race_date)}. Add your result.</span>
                  </span>
                  <RiArrowRightLine className="size-5 shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {next ? (
          <section className="flex flex-col gap-2">
            <NextRace race={next} racesPath={racesPath} owner />
            <UpcomingRows races={later} racesPath={racesPath} />
          </section>
        ) : (
          <div className="flex flex-col items-start gap-4 rounded-3xl bg-background-secondary-default p-5">
            <div>
              <h2 className="text-[20px] leading-7 font-semibold tracking-tight">What are you racing next?</h2>
              <p className="mt-1 max-w-[46ch] text-body-2-regular text-text-secondary">Add it and your page counts down to the start line, so friends know when to track you.</p>
            </div>
            <ButtonLink href="/dashboard/add" leadingIcon={RiAddLine} className="h-11 px-4">Add a race</ButtonLink>
          </div>
        )}

        {bests.length > 0 && <Section title="Personal bests"><PersonalBests bests={bests} racesPath={racesPath} /></Section>}

        {rows.length > 0 && (
          <Section title="Results" count={rows.length} action={<ButtonLink href="/dashboard/add" variant="secondary" leadingIcon={RiAddLine} className="h-11">Add result</ButtonLink>}>
            <p className="mb-4 max-w-[60ch] text-body-regular text-text-secondary">
              Registration asking for proof of time? Copy the official link from any race.
              {withoutProof > 0 && ` ${withoutProof} ${withoutProof === 1 ? 'race still needs one' : 'races still need one'}.`}
            </p>
            <RaceList rows={rows} owner />
          </Section>
        )}

        {rows.length === 0 && <div className="mx-auto w-full max-w-[380px] lg:hidden"><Passport user={user} races={races} qrSvg={qrSvg} /></div>}
      </div>
    </div>
  )
}

function Passport({ user, races, qrSvg }: { user: DbUser; races: DbUserRace[]; qrSvg: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PassportFlip user={passportUser(user)} stats={computePassportStats(races)} username={user.username} qrSvg={qrSvg} />
      <ChangeStyle />
    </div>
  )
}

function ChangeStyle() {
  return <ButtonLink href="/dashboard/passport/style" variant="secondary" leadingIcon={RiPaletteLine} className="h-11">Change passport style</ButtonLink>
}
