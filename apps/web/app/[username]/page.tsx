import { cache } from 'react'
import { supabaseAdmin } from '@/lib/supabase'
import type { DbUser } from '@/lib/supabase'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import AthletePage from '@/components/AthletePage'
import { qrToSvg } from '@/lib/qr'

// Shared by the metadata and the page, so each visit looks the athlete up once.
const getAthlete = cache(async (username: string) => {
  const { data } = await supabaseAdmin
    .from('users').select('*').eq('username', username).single<DbUser>()
  return data
})

// ─── Metadata ──────────────────────────────────────────────────────────────────

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params
  const user = await getAthlete(username)

  if (!user) return { title: 'Athlete page | myrace.fyi' }
  return {
    title: `${user.name} | myrace.fyi`,
    description: `${user.name}'s next race, personal bests and official results.`,
    twitter: {
      card: 'summary_large_image',
      title: `${user.name} | myrace.fyi`,
      description: `${user.name}'s next race, personal bests and official results.`,
    },
  }
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default async function PublicAthletePage({ params, searchParams }: {
  params: Promise<{ username: string }>
  searchParams: Promise<{ from?: string }>
}) {
  const { username } = await params
  const { from } = await searchParams

  const user = await getAthlete(username)
  if (!user) notFound()

  const [{ data: races }, qrSvg] = await Promise.all([
    supabaseAdmin.from('user_races').select('*').eq('user_id', user.id),
    qrToSvg(`https://myrace.fyi/${username}`, '#0a0a0a'),
  ])

  return (
    <AthletePage
      user={user}
      races={races ?? []}
      qrSvg={qrSvg}
      basePath={`/${username}`}
      backHref={from === 'dashboard' ? '/dashboard' : undefined}
    />
  )
}
