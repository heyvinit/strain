/* eslint-disable @next/next/no-img-element */
import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { RiArrowRightLine } from '@remixicon/react'
import { auth, signIn } from '@/auth'
import AthletePage from '@/components/AthletePage'
import { Button, ButtonLink } from '@/components/base/buttons/button'
import { computePassportStats, passportUser } from '@/components/PassportCard'
import PassportFlip from '@/components/PassportFlip'
import FeaturedAthletes from '@/components/FeaturedAthletes'
import NextRace from '@/components/NextRace'
import RaceFinder from '@/components/RaceFinder'
import RaceList from '@/components/RaceList'
import StickyStart from '@/components/StickyStart'
import { LinkButtons } from '@/components/ProfileLinks'
import { DEMO_USER, demoRaces } from '@/lib/demo'
import { featuredAthletes } from '@/lib/featured'
import { suggestedEvents } from '@/lib/events'
import { parseLinks, socialKind } from '@/lib/links'
import { qrToSvg } from '@/lib/qr'
import { toRaceRows } from '@/lib/race-rows'
import { sortRaces } from '@/lib/races'

const H2 = 'max-w-[18ch] text-[clamp(1.875rem,3.6vw,2.75rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance'

async function start() {
  'use server'
  await signIn('google', { redirectTo: '/dashboard' })
}

export default async function LandingPage() {
  const session = await auth()
  if (session) redirect('/dashboard')

  const races = demoRaces()
  const [qrSvg, athletes] = await Promise.all([qrToSvg('https://myrace.fyi/demo', '#0a0a0a'), featuredAthletes()])

  return (
    <div className="min-h-dvh overflow-x-clip bg-background-full text-text-primary">
      <header className="mx-auto flex max-w-[1160px] items-center justify-between px-5 py-4">
        <img src="/myrace-logo.svg" alt="myrace" className="h-6 w-auto" />
        <ButtonLink href="/login" variant="secondary" className="h-11 px-4">Sign in</ButtonLink>
      </header>

      <main>
        <section className="mx-auto grid max-w-[1160px] items-center gap-12 px-5 pt-6 pb-12 sm:pt-10 sm:pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16 lg:pt-14">
          <div>
            <h1 className="max-w-[12ch] text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-balance">
              One link for every race you run
            </h1>
            <p className="mt-6 max-w-[42ch] text-[18px] leading-7 text-pretty text-text-secondary">
              Your next start line, your PBs and your official results on one page. Put it in your bio and stop typing times into it.
            </p>
            <div data-start className="mt-8 flex flex-col gap-2 sm:flex-row">
              <form action={start}><Button type="submit" className="h-12 w-full px-5 text-body-2-medium">Create your page</Button></form>
              <ButtonLink href="/demo" variant="secondary" trailingIcon={RiArrowRightLine} className="h-12 px-5 text-body-2-medium">See an example</ButtonLink>
            </div>
          </div>

          {/* The real public page, shown at phone size. */}
          <div className="relative mx-auto w-full max-w-[460px]">
            <Image src="/race-fallbacks/running/1.jpg" alt="" width={920} height={1150} priority className="h-[600px] w-full rounded-[32px] object-cover" />
            <div inert aria-hidden className="absolute inset-x-0 bottom-0 mx-auto h-[540px] w-[300px] max-[350px]:w-[252px] overflow-hidden rounded-t-[36px] border-x-[7px] border-t-[7px] border-neutral-950 bg-background-full">
              <div className="w-[390px] origin-top-left scale-[0.733] max-[350px]:scale-[0.61]">
                <AthletePage user={DEMO_USER} races={races} qrSvg={qrSvg} basePath="/demo" phone />
              </div>
            </div>
          </div>
        </section>

        {athletes.length > 0 && (
          <section className="mx-auto max-w-[1160px] pt-2 pb-12 sm:pb-20">
            <h2 className={`${H2} mb-6 px-5 sm:mb-8`}>Already racing with it</h2>
            <FeaturedAthletes athletes={athletes} />
          </section>
        )}

        <section className="mx-auto max-w-[1160px] px-2 sm:px-5">
          <div className="grid gap-8 rounded-[32px] bg-background-secondary-default px-4 py-8 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-14">
            <div className="min-w-0 px-1">
              <h2 className={H2}>Type a race. The rest fills itself in</h2>
              <p className="mt-4 max-w-[42ch] text-body-2-regular text-pretty text-text-secondary">
                Official dates, categories and logos for marathons, Hyrox, Ironman, Oceanman and more. Short forms and wrong spellings work too. Try it.
              </p>
            </div>
            <RaceFinder initial={suggestedEvents()} />
          </div>
        </section>

        <Feature title="People know when to cheer" text="Your page counts down to your next race, with your bib and the event page. Anyone can add it to their calendar.">
          <NextRace race={sortRaces(races).upcoming[0]} racesPath="/demo/races" />
        </Feature>

        <Feature flip title="Your proof of time, ready to paste" text="Big races ask for an official result when you register. Paste a result link once, then copy it whenever a form wants it.">
          <RaceList rows={toRaceRows(races, '/demo/races').slice(0, 3)} owner />
        </Feature>

        <section className="mx-auto grid max-w-[1160px] gap-16 px-5 py-12 lg:grid-cols-2 lg:gap-20 lg:py-16">
          <div className="min-w-0">
            <h2 className={H2}>A passport that fills up as you race</h2>
            <p className="mt-4 mb-8 max-w-[46ch] text-body-2-regular text-pretty text-text-secondary">Races, countries and best times on one card. Turn it over and anyone at the expo can scan it.</p>
            <div className="max-w-[460px]"><PassportFlip user={passportUser(DEMO_USER)} stats={computePassportStats(races)} username={DEMO_USER.username} qrSvg={qrSvg} /></div>
          </div>
          <div className="min-w-0">
            <h2 className={H2}>Everything else you link to</h2>
            <p className="mt-4 mb-8 max-w-[46ch] text-body-2-regular text-pretty text-text-secondary">Coaching, training plans, fundraisers, your club. It all sits beside the results that back it up.</p>
            <LinkButtons links={parseLinks(DEMO_USER.links).filter(l => !socialKind(l.url))} />
          </div>
        </section>

        <section className="mx-auto max-w-[1160px] px-2 py-12 sm:px-5 sm:py-20">
          <div data-start className="flex flex-col items-start justify-between gap-8 rounded-[32px] bg-neutral-950 p-8 text-white sm:p-12 lg:flex-row lg:items-end">
            <h2 className="max-w-[16ch] text-[clamp(2rem,5vw,3.5rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance">Your last race is a good place to start</h2>
            <form action={start}><Button type="submit" variant="secondary" className="h-12 px-5 text-body-2-medium">Create your page</Button></form>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1160px] flex-col gap-4 border-t border-separator-border px-5 py-8 text-body-regular text-text-secondary sm:flex-row sm:items-center sm:justify-between">
        <a href="https://www.instagram.com/hey.vinit" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2 hover:text-text-primary">
          <Image src="/vinit.jpg" alt="" width={48} height={48} className="size-6 rounded-full object-cover object-top" />
          Built for athletes, by an athlete: hey.vinit
        </a>
        <nav aria-label="Footer" className="flex gap-5">
          <Link href="/blog" className="flex min-h-11 items-center hover:text-text-primary">Race guides</Link>
          <Link href="/privacy" className="flex min-h-11 items-center hover:text-text-primary">Privacy</Link>
          <Link href="/terms" className="flex min-h-11 items-center hover:text-text-primary">Terms</Link>
        </nav>
      </footer>

      <StickyStart>
        <form action={start} className="mx-auto max-w-[460px]"><Button type="submit" className="h-13 w-full text-body-2-medium">Create your page</Button></form>
      </StickyStart>
    </div>
  )
}

function Feature({ title, text, flip = false, children }: { title: string; text: string; flip?: boolean; children: React.ReactNode }) {
  return (
    <section className="mx-auto grid max-w-[1160px] items-center gap-6 px-5 py-12 lg:grid-cols-2 lg:gap-20 lg:py-16">
      <div className={flip ? 'lg:order-2' : undefined}>
        <h2 className={H2}>{title}</h2>
        <p className="mt-4 max-w-[46ch] text-body-2-regular text-pretty text-text-secondary">{text}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}
