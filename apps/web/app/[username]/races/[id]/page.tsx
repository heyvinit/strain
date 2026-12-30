import { notFound } from 'next/navigation'
import RaceDetail from '@/components/RaceDetail'
import { personalBests } from '@/lib/races'
import { supabaseAdmin } from '@/lib/supabase'
import type { DbUser, DbUserRace } from '@/lib/supabase'

export default async function PublicRacePage({ params }: { params: Promise<{ username: string; id: string }> }) {
  const { username, id } = await params

  const { data: user } = await supabaseAdmin
    .from('users').select('id, name').eq('username', username).single<Pick<DbUser, 'id' | 'name'>>()
  if (!user) notFound()

  const [{ data }, { data: photos }] = await Promise.all([
    supabaseAdmin.from('user_races').select('*').eq('user_id', user.id),
    supabaseAdmin.from('race_photos').select('*').eq('race_id', id)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ])
  const races: DbUserRace[] = data ?? []
  const race = races.find(r => r.id === id)
  if (!race) notFound()

  return (
    <RaceDetail
      race={race}
      photos={photos ?? []}
      backHref={`/${username}`}
      backLabel={user.name ?? username}
      isPb={personalBests(races).some(pb => pb.race.id === id)}
    />
  )
}
