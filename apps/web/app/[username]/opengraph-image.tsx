/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
import { ImageResponse } from 'next/og'
import { formatDate, formatTime, personalBests, sortRaces } from '@/lib/races'
import { supabaseAdmin } from '@/lib/supabase'
import type { DbUser, DbUserRace } from '@/lib/supabase'

export const runtime = 'edge'
export const alt = 'Athlete page on myrace.fyi'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** What a shared athlete link looks like: who, their next race and their fastest times. */
export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const { data: user } = await supabaseAdmin
    .from('users').select('*').eq('username', username).single<DbUser>()
  const { data } = user
    ? await supabaseAdmin.from('user_races').select('*').eq('user_id', user.id)
    : { data: null }

  const races: DbUserRace[] = data ?? []
  const next = sortRaces(races).upcoming[0]
  const bests = personalBests(races).slice(0, 3)
  const name = user?.name ?? username

  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', background: '#0a0a0a', color: '#fff', padding: 64 }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {user?.avatar_url && <img src={user.avatar_url} width={148} height={148} style={{ borderRadius: 40, objectFit: 'cover', marginRight: 36 }} />}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'block', lineClamp: 1, fontSize: name.length > 20 ? 60 : 80, lineHeight: 1.1, letterSpacing: '-0.045em' }}>{name}</div>
            <div style={{ display: 'flex', marginTop: 8, fontSize: 30, color: '#a3a3a3' }}>{`myrace.fyi/${username}`}</div>
          </div>
        </div>

        {next && (
          <div style={{ display: 'flex', flexDirection: 'column', background: '#b33400', borderRadius: 32, padding: '26px 34px' }}>
            <div style={{ display: 'flex', fontSize: 26, color: '#ffe6d9' }}>{['Next race', next.race_date && formatDate(next.race_date, 'long')].filter(Boolean).join(' · ')}</div>
            <div style={{ display: 'block', lineClamp: 1, marginTop: 4, fontSize: 48, lineHeight: 1.2, letterSpacing: '-0.035em' }}>{next.race_name}</div>
          </div>
        )}

        <div style={{ display: 'flex' }}>
          {bests.length > 0
            ? bests.map(best => (
              <div key={best.label} style={{ display: 'flex', flexDirection: 'column', width: 350 }}>
                <div style={{ display: 'flex', fontSize: 28, color: '#a3a3a3' }}>{best.label}</div>
                <div style={{ display: 'flex', fontSize: 72, lineHeight: 1.1, letterSpacing: '-0.045em' }}>{formatTime(best.race.net_time)}</div>
              </div>
            ))
            : <div style={{ display: 'flex', fontSize: 36, color: '#a3a3a3' }}>Races, results and links on one page</div>}
        </div>
      </div>
    ),
    size,
  )
}
