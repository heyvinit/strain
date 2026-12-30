import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { searchRunSignup } from '@/lib/events/runsignup'

/** Upcoming races beyond our own list: ?q=houston half */
export async function GET(req: NextRequest) {
  if (!(await auth())?.user) return NextResponse.json({ events: [] }, { status: 401 })
  const q = (req.nextUrl.searchParams.get('q') ?? '').replace(/\b20\d\d\b/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
  if (q.length < 4) return NextResponse.json({ events: [] })
  try {
    return NextResponse.json({ events: await searchRunSignup(q) })
  } catch (e) {
    console.error('[event search]', String(e))
    return NextResponse.json({ events: [] }, { status: 502 })
  }
}
