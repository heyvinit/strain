import { type NextRequest, NextResponse } from 'next/server'

import { resolveMobileUser } from '@/lib/mobile-auth'
import { supabaseAdmin } from '@/lib/supabase'

interface ConnectBody {
  code: string
  scope?: string
}

interface StravaTokenResponse {
  access_token: string
  refresh_token: string
  expires_at: number
  athlete?: { id: number }
}

// Exchange a Strava OAuth code for tokens and persist them in provider_connections
// keyed to the signed-in mobile user. The client never sees STRAVA_CLIENT_SECRET.
export async function POST(req: NextRequest) {
  const user = await resolveMobileUser(req)
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  let body: ConnectBody
  try {
    body = (await req.json()) as ConnectBody
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
  }
  if (!body.code) return NextResponse.json({ error: 'Missing code' }, { status: 400 })

  const clientId = process.env.STRAVA_CLIENT_ID
  const clientSecret = process.env.STRAVA_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: 'Strava not configured' }, { status: 500 })
  }

  const tokenRes = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code: body.code,
      grant_type: 'authorization_code',
    }),
  })
  if (!tokenRes.ok) {
    const text = await tokenRes.text()
    return NextResponse.json(
      { error: 'Strava token exchange failed', detail: text },
      { status: 502 },
    )
  }
  const token = (await tokenRes.json()) as StravaTokenResponse

  const { error } = await supabaseAdmin.from('provider_connections').upsert(
    {
      user_id: user.id,
      provider: 'strava',
      provider_user_id: token.athlete?.id ? String(token.athlete.id) : null,
      access_token: token.access_token,
      refresh_token: token.refresh_token,
      expires_at: new Date(token.expires_at * 1000).toISOString(),
      scope: body.scope ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,provider' },
  )

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
