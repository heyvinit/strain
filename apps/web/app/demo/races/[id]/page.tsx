import { notFound } from 'next/navigation'
import RaceDetail from '@/components/RaceDetail'
import { DEMO_PHOTOS, DEMO_USER, demoRaces } from '@/lib/demo'
import { personalBests } from '@/lib/races'

export const dynamic = 'force-dynamic'

export default async function DemoRacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const races = demoRaces()
  const race = races.find(r => r.id === id)
  if (!race) notFound()
  return <RaceDetail race={race} photos={DEMO_PHOTOS} backHref="/demo" backLabel={DEMO_USER.name!} isPb={personalBests(races).some(pb => pb.race.id === id)} />
}
