import { distanceKey, timeToSecs } from './races'
import { supabaseAdmin } from './supabase'

/** Recalculates is_pb for all completed running + Hyrox races for a user. */
export async function recalcPBs(userId: string): Promise<void> {
  const { data: races } = await supabaseAdmin
    .from('user_races')
    .select('id, distance, net_time, status, sport')
    .eq('user_id', userId)
    .eq('status', 'completed')

  if (!races?.length) return

  const runningRaces = races.filter(r => !r.sport || r.sport === 'running')
  const hyroxRaces = races.filter(r => r.sport === 'hyrox')

  // Find fastest per category for running
  const best: Record<string, number> = {}
  const bestId: Record<string, string> = {}

  for (const r of runningRaces) {
    if (!r.net_time) continue
    const key = distanceKey(r.distance)
    const cat = key === 'other' ? `other:${r.distance.toLowerCase().trim()}` : key
    const secs = timeToSecs(r.net_time)
    if (best[cat] === undefined || secs < best[cat]) {
      best[cat] = secs
      bestId[cat] = r.id
    }
  }

  // Find fastest Hyrox time (single category)
  let bestHyroxSecs = Infinity
  let bestHyroxId: string | null = null
  for (const r of hyroxRaces) {
    if (!r.net_time) continue
    const secs = timeToSecs(r.net_time)
    if (secs < bestHyroxSecs) {
      bestHyroxSecs = secs
      bestHyroxId = r.id
    }
  }

  const pbIds = new Set(Object.values(bestId))
  if (bestHyroxId) pbIds.add(bestHyroxId)

  // Reset is_pb on all running + hyrox races, then flip winners
  const trackedIds = [...runningRaces, ...hyroxRaces].map(r => r.id)
  if (trackedIds.length > 0) {
    await supabaseAdmin
      .from('user_races')
      .update({ is_pb: false })
      .in('id', trackedIds)
  }

  if (pbIds.size > 0) {
    await supabaseAdmin
      .from('user_races')
      .update({ is_pb: true })
      .in('id', [...pbIds])
  }
}
