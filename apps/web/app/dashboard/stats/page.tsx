import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { auth } from '@/auth'
import { Avatar } from '@/components/base/avatar/avatar'
import ScreenHeader from '@/components/ScreenHeader'
import { getStats, isOwner } from '@/lib/stats'

export const metadata: Metadata = { title: 'Stats', robots: { index: false } }

export default async function StatsPage() {
  const session = await auth()
  if (!isOwner(session?.user?.userId)) notFound()
  const stats = await getStats()
  const most = Math.max(1, ...stats.days.map(d => d.count))

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-8 px-5 text-text-primary">
      <div>
        <ScreenHeader title="Stats" backHref="/dashboard/profile" />
        <dl className="grid grid-cols-2 gap-2">
          <Tile label="People on Myrace" value={stats.users} wide />
          <Tile label="New today" value={stats.today} />
          <Tile label="New in 7 days" value={stats.week} />
          <Tile label="Added a race" value={stats.withRace} note={`of ${stats.users}`} />
          <Tile label="Races added" value={stats.races} />
        </dl>
      </div>

      <section>
        <h2 className="mb-4 text-[20px] leading-7 font-semibold tracking-tight">New people each day</h2>
        <ol className="flex h-36 items-end gap-1">
          {stats.days.map(d => (
            <li key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="sr-only">{d.label}: {d.count}</span>
              {d.count > 0 && <span aria-hidden className="text-caption-1-medium text-text-secondary tabular-nums">{d.count}</span>}
              <span
                aria-hidden
                className={d.count ? 'w-full rounded-md bg-accent-500' : 'w-full rounded-md bg-background-secondary-default'}
                style={{ height: d.count ? `${(d.count / most) * 80}%` : 4 }}
              />
            </li>
          ))}
        </ol>
        <p aria-hidden className="mt-2 flex justify-between text-body-regular text-text-secondary">
          <span>{stats.days[0].label}</span><span>Today</span>
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-[20px] leading-7 font-semibold tracking-tight">Latest people</h2>
        <ul className="flex flex-col divide-y divide-separator-border">
          {stats.latest.map(u => (
            <li key={u.username}>
              <Link href={`/${u.username}?from=stats`} prefetch={false} className="flex min-h-16 items-center gap-3 py-2">
                <Avatar src={u.avatar ?? undefined} alt="" initials={(u.name ?? u.username)[0]?.toUpperCase()} className="size-10" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-medium">{u.name ?? u.username}</span>
                  <span className="block truncate text-body-regular text-text-secondary">{u.joined}</span>
                </span>
                <span className="shrink-0 text-body-regular text-text-secondary">
                  {u.races === 0 ? 'No races yet' : `${u.races} ${u.races === 1 ? 'race' : 'races'}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function Tile({ label, value, note, wide }: { label: string; value: number; note?: string; wide?: boolean }) {
  return (
    <div className={`flex flex-col rounded-3xl bg-background-secondary-default p-4 ${wide ? 'col-span-2' : ''}`}>
      <dt className="text-body-regular text-text-secondary">{label}</dt>
      <dd className={`font-semibold tracking-tight tabular-nums ${wide ? 'text-[44px] leading-[52px]' : 'text-[28px] leading-9'}`}>
        {value.toLocaleString('en-IN')}
        {note && <span className="ml-1.5 text-body-regular font-normal tracking-normal text-text-secondary">{note}</span>}
      </dd>
    </div>
  )
}
