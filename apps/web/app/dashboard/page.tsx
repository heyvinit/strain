import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { supabaseAdmin } from '@/lib/supabase'
import type { DbUser } from '@/lib/supabase'
import DashboardHome from '@/components/DashboardHome'
import { qrToSvg } from '@/lib/qr'

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const { userId, username } = session.user

  const [{ data: user, error }, { data: races, error: racesError }, qrSvg] = await Promise.all([
    supabaseAdmin.from('users').select('*').eq('id', userId).single<DbUser>(),
    supabaseAdmin.from('user_races').select('*').eq('user_id', userId),
    qrToSvg(`https://myrace.fyi/${username}`, '#0a0a0a'),
  ])
  // An outage must not look like an account with no races.
  if (!user || racesError) throw new Error(`Could not load the dashboard: ${(error ?? racesError)?.message}`)

  return <DashboardHome user={user} races={races ?? []} qrSvg={qrSvg} racesPath="/dashboard/races" publicHref={`/${username}?from=dashboard`} />
}
