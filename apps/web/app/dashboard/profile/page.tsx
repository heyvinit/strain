import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { RiArrowRightLine, RiEyeLine } from '@remixicon/react'
import { ButtonLink } from '@/components/base/buttons/button'
import PageEditor from '@/components/PageEditor'
import ProfileSettings from '@/components/ProfileSettings'
import { parseLinks } from '@/lib/links'
import { isOwner } from '@/lib/stats'
import { supabaseAdmin } from '@/lib/supabase'
import type { DbUser } from '@/lib/supabase'

export default async function ProfilePage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  // select('*') because bio and links only exist once their migration has run.
  const { data: user } = await supabaseAdmin.from('users').select('*').eq('id', session.user.userId).single<DbUser>()
  if (!user) redirect('/dashboard')

  return (
    <div className="mx-auto grid max-w-[960px] gap-12 px-5 pt-6 text-text-primary lg:grid-cols-2 lg:gap-16 lg:pt-10">
      <section>
        <div className="mb-6 flex items-center justify-between gap-3">
          <h1 className="text-[28px] leading-8 font-semibold tracking-tight">Your page</h1>
          <ButtonLink href={`/${user.username}?from=dashboard`} variant="secondary" leadingIcon={RiEyeLine} className="h-11">View</ButtonLink>
        </div>
        <PageEditor bio={user.bio ?? ''} clubName={user.club_name ?? ''} links={parseLinks(user.links)} />
        <ButtonLink href="/dashboard/passport/style" variant="secondary" trailingIcon={RiArrowRightLine} className="mt-2 h-12 w-full">Change passport style</ButtonLink>
        {isOwner(user.id) && <ButtonLink href="/dashboard/stats" variant="secondary" trailingIcon={RiArrowRightLine} className="mt-2 h-12 w-full">Myrace stats</ButtonLink>}
      </section>
      <section>
        <h2 className="mb-6 text-[20px] leading-8 font-semibold tracking-tight">Account</h2>
        <ProfileSettings
          name={user.name} username={user.username} avatarUrl={user.avatar_url} email={user.email}
          emailPreRace={user.email_pre_race ?? true} emailPostRace={user.email_post_race ?? true}
        />
      </section>
    </div>
  )
}
