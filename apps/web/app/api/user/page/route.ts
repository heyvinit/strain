import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { MAX_BIO, MAX_LINKS, normalizeUrl } from '@/lib/links'
import { supabaseAdmin } from '@/lib/supabase'

const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status })

/** PATCH: the parts of the public page an athlete writes themselves (bio, club, links). */
export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return fail('Not authenticated', 401)

  const body = await req.json().catch(() => null)
  if (typeof body?.bio !== 'string' || typeof body?.clubName !== 'string' || !Array.isArray(body?.links)) return fail('Invalid request', 400)
  if (body.bio.length > MAX_BIO) return fail(`Keep your bio under ${MAX_BIO} characters.`, 400)
  if (body.links.length > MAX_LINKS) return fail(`You can add up to ${MAX_LINKS} links.`, 400)

  const links = []
  for (const link of body.links) {
    const url = typeof link?.url === 'string' ? normalizeUrl(link.url) : null
    if (!url) return fail(`“${String(link?.url ?? '')}” is not a web address.`, 400)
    links.push({ url, label: String(link.label ?? '').trim().slice(0, 60) })
  }

  const { error } = await supabaseAdmin
    .from('users')
    .update({ bio: body.bio.trim() || null, club_name: body.clubName.trim().slice(0, 60) || null, links })
    .eq('id', session.user.userId)

  if (error) {
    console.error('Saving the profile page failed:', error)
    return fail('Your page could not be saved. Try again in a minute.', 500)
  }
  return NextResponse.json({ success: true, links })
}
