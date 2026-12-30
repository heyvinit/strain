import { auth } from '@/auth'
import { notFound } from 'next/navigation'
import { RiImageLine } from '@remixicon/react'
import { ButtonLink } from '@/components/base/buttons/button'
import RaceActions from '@/components/RaceActions'
import RaceDetail from '@/components/RaceDetail'
import { personalBests } from '@/lib/races'
import { supabaseAdmin } from '@/lib/supabase'
import type { DbUserRace } from '@/lib/supabase'

export default async function RaceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [session, { data: race }, { data: photos }] = await Promise.all([
    auth(),
    supabaseAdmin.from('user_races').select('*').eq('id', id).single<DbUserRace>(),
    supabaseAdmin.from('race_photos').select('*').eq('race_id', id)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ])
  if (!race) notFound()

  const { data: all } = await supabaseAdmin.from('user_races').select('*').eq('user_id', race.user_id)
  const isPb = personalBests((all ?? []) as DbUserRace[]).some(pb => pb.race.id === id)
  const owner = session?.user.userId === race.user_id

  return (
    <RaceDetail race={race} photos={photos ?? []} backHref="/dashboard" backLabel="Home" isPb={isPb} owner={owner}>
      {owner && (
        <div className="mt-6 flex flex-col gap-2">
          {race.status === 'completed' && race.net_time && (
            <ButtonLink href={`/dashboard/card?raceId=${race.id}`} variant="secondary" leadingIcon={RiImageLine} className="h-12">Make a story card</ButtonLink>
          )}
          <RaceActions
            raceId={race.id}
            status={race.status}
            race={{
              raceName: race.race_name, raceDate: race.race_date, distance: race.distance, bibNumber: race.bib_number,
              country: race.country, sport: race.sport, netTime: race.net_time, pace: race.pace,
              overallPosition: race.overall_position, categoryPosition: race.category_position,
              category: race.category, resultUrl: race.result_url,
            }}
          />
        </div>
      )}
    </RaceDetail>
  )
}
