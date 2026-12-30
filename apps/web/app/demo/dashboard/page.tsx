import { notFound } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import DashboardHome from '@/components/DashboardHome'
import { DEMO_USER, demoRaces } from '@/lib/demo'
import { qrToSvg } from '@/lib/qr'

export const dynamic = 'force-dynamic'

/** Local preview of the signed-in home, for working on it without a database. */
export default async function DemoDashboardPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return (
    <div className="min-h-screen bg-background-full pb-32">
      <DashboardHome user={DEMO_USER} races={demoRaces()} qrSvg={await qrToSvg('https://myrace.fyi/demo', '#0a0a0a')} racesPath="/demo/races" publicHref="/demo" />
      <BottomNav />
    </div>
  )
}
