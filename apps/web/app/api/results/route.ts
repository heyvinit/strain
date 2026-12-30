import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { findRaces, findResults, isSource, nyrrHistory } from '@/lib/results/finder'

export const maxDuration = 60

const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 80) : '')

/** Past races by name: ?q=bengaluru marathon 2025 */
export async function GET(req: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ success: false }, { status: 401 })
  return NextResponse.json({ success: true, races: await findRaces(clean(req.nextUrl.searchParams.get('q'))) })
}

/** Someone's result in one race, by name or bib. Without a query it looks for the signed-in athlete. */
export async function POST(req: NextRequest) {
  const user = (await auth())?.user
  if (!user) return NextResponse.json({ success: false }, { status: 401 })
  try {
    const { source, id, query, runner, name } = await req.json()
    if (Number.isInteger(runner)) return NextResponse.json({ success: true, matches: await nyrrHistory(runner, clean(name)) })

    const wanted = clean(query) || clean(user.name)
    if (!isSource(source, id) || (wanted.length < 2 && !/^\d+$/.test(wanted))) return NextResponse.json({ success: false }, { status: 400 })
    return NextResponse.json({ success: true, query: wanted, ...await findResults(source, id, wanted) })
  } catch (e) {
    console.error('[results]', String(e))
    return NextResponse.json({ success: false }, { status: 502 })
  }
}
