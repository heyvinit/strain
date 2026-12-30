import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { parseEvent } from '@/lib/parsers/event'
import { openEventPage } from '@/lib/scraper'

export const maxDuration = 60

/** Reads an upcoming race from its event page. */
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false }, { status: 401 })

  const { url } = await req.json().catch(() => ({}))
  if (typeof url !== 'string' || !url.trim()) return NextResponse.json({ success: false }, { status: 400 })
  try {
    const page = await openEventPage(url)
    const event = parseEvent(page.html, page.text)
    return NextResponse.json(event ? { success: true, event } : { success: false })
  } catch (error) {
    console.error('[event]', error instanceof Error ? error.message : error)
    return NextResponse.json({ success: false })
  }
}
