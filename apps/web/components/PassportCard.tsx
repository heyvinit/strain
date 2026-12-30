/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from 'react'
import type { DbUser, DbUserRace } from '@/lib/supabase'
import { resolveUserTheme } from '@/lib/passport-themes'
import type { PassportTheme } from '@/lib/passport-themes'
import { countryToFlag } from '@/lib/countries'
import { personalBests } from '@/lib/races'
import { cx } from '@/utils/cx'

// ─── Stats ────────────────────────────────────────────────────────────────────

export interface PassportStats {
  completed: number
  upcoming: number
  countries: string[]
  /** Year of the first finished race. */
  since: string | null
  pbs: { fm?: string; hm?: string; hyrox?: string; '10k'?: string; '5k'?: string }
}

export function computePassportStats(races: DbUserRace[]): PassportStats {
  const completed = races.filter(r => r.status === 'completed')
  const time = Object.fromEntries(personalBests(races).map(pb => [pb.key, pb.race.net_time ?? undefined]))
  const years = completed.flatMap(r => (r.race_date ? [r.race_date.slice(0, 4)] : [])).sort()

  return {
    completed: completed.length,
    upcoming: races.filter(r => r.status === 'upcoming').length,
    // Only countries actually raced in; a registration is not a stamp yet.
    countries: [...new Set(completed.flatMap(r => (r.country?.trim() ? [r.country.trim()] : [])))],
    since: years[0] ?? null,
    pbs: { fm: time.fm, hm: time.hm, hyrox: time.hyrox, '10k': time['10k'], '5k': time['5k'] },
  }
}

export type PassportUser = Pick<DbUser, 'name' | 'avatar_url' | 'passport_theme'> & { email?: never }

/** Strips a user record to what the card prints, so nothing private reaches the browser. */
export function passportUser({ name, avatar_url, passport_theme }: DbUser): PassportUser {
  return { name, avatar_url, passport_theme }
}

// ─── Card surface ─────────────────────────────────────────────────────────────

export function PassportSurface({ theme, className, children, id }: {
  theme: PassportTheme
  className?: string
  children: ReactNode
  id?: string
}) {
  return (
    <div
      id={id}
      className={cx('relative aspect-[1.586] w-full overflow-hidden rounded-2xl text-white', className)}
      style={{ backgroundImage: theme.texture ? `${theme.texture}, ${theme.gradient}` : theme.gradient }}
    >
      {children}
      <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_0_rgb(255_255_255/0.16),inset_0_0_0_1px_rgb(255_255_255/0.07)]" />
    </div>
  )
}

function mrzLine(username: string): string {
  const issued = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase().replace(' ', '')
  const start = `MYRACE<<${username.toUpperCase().replace(/_/g, '<')}`
  const end = `ISSUED${issued}<<MYRACE.FYI`
  return start + '<'.repeat(Math.max(2, 42 - start.length - end.length)) + end
}

/** Front of the athlete passport. Static: PassportFlip adds the motion and the QR side. */
export default function PassportCard({ user, stats, username, theme: themeProp }: {
  user: Pick<DbUser, 'name' | 'avatar_url' | 'passport_theme'>
  stats: PassportStats
  username: string
  theme?: PassportTheme
}) {
  const theme = themeProp ?? resolveUserTheme(user.passport_theme)
  const flags = stats.countries.flatMap(c => {
    const flag = countryToFlag(c)
    return flag ? [{ country: c, flag }] : []
  })
  const shown = flags.slice(0, 4)

  return (
    <PassportSurface theme={theme} id="passport-card">
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-start justify-between px-5 pt-5">
          <img src="/myrace-logo.svg" alt="myrace" className="h-4 w-auto invert" />
          <span className="text-caption-1-medium" style={{ color: theme.accent }}>Athlete passport</span>
        </div>

        <div className="flex items-center gap-3 px-5">
          {user.avatar_url && <img src={user.avatar_url} alt="" referrerPolicy="no-referrer" className="size-11 rounded-xl object-cover" />}
          <div className="min-w-0">
            <p className="truncate text-[20px] leading-6 font-semibold tracking-tight">{user.name ?? username}</p>
            <p className="truncate text-body-regular text-white/60">@{username}</p>
          </div>
        </div>

        <div>
          <dl className="flex gap-7 px-5 pb-3">
            <Stat label="Races">{stats.completed}</Stat>
            {stats.since && <Stat label="Since">{stats.since}</Stat>}
            {shown.length > 0 && (
              <Stat label={flags.length === 1 ? 'Country' : 'Countries'}>
                <span className="flex items-center gap-1">
                  {shown.map(f => <span key={f.country} role="img" aria-label={f.country}>{f.flag}</span>)}
                  {flags.length > shown.length && <span className="text-white/60">+{flags.length - shown.length}</span>}
                </span>
              </Stat>
            )}
          </dl>
          <p aria-hidden className="overflow-hidden px-5 py-2 font-mono text-[9px] tracking-[0.12em] whitespace-nowrap text-white/40" style={{ background: theme.mrzBg }}>
            {mrzLine(username)}
          </p>
        </div>
      </div>
    </PassportSurface>
  )
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-caption-1-medium text-white/60">{label}</dt>
      <dd className="text-body-semibold tabular-nums">{children}</dd>
    </div>
  )
}
