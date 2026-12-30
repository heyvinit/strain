import type { NextRequest } from 'next/server'

import { supabaseAdmin } from './supabase'
import type { DbUser } from './supabase'

// Pull the Supabase auth user from the `Authorization: Bearer <jwt>` header on
// mobile requests, then return the linked `public.users` row.
// Returns null when the header is missing, invalid, or unlinked.
export async function resolveMobileUser(req: NextRequest): Promise<DbUser | null> {
  const header = req.headers.get('authorization') ?? req.headers.get('Authorization')
  if (!header?.startsWith('Bearer ')) return null
  const token = header.slice('Bearer '.length).trim()
  if (!token) return null

  const { data, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !data.user) return null

  const { data: row } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('auth_user_id', data.user.id)
    .maybeSingle<DbUser>()

  return row ?? null
}
