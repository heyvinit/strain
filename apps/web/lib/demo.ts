import type { DbRacePhoto, DbUser, DbUserRace, SportType } from './supabase'

// A made-up athlete at real races, for /demo and the landing page. Race names,
// dates and sites are real; the times, bibs and placings are not.

export const DEMO_USER: DbUser = {
  id: 'demo', strava_id: null, google_id: null, username: 'demo', name: 'Aarav Mehta',
  avatar_url: '/race-fallbacks/running/9.jpg', city: 'Mumbai', country: 'India', email: 'demo@example.com',
  email_pre_race: true, email_post_race: true, passport_theme: 'midnight:grid', club_name: 'Sunday Long Run',
  bio: 'Marathons, a little Hyrox, one Ironman 70.3 so far. Chasing sub-3:15.',
  links: [
    { label: 'Instagram', url: 'https://instagram.com' },
    { label: 'Strava', url: 'https://strava.com' },
    { label: 'My marathon training plan', url: 'https://example.com/plan' },
    { label: 'Fundraising for school meals', url: 'https://example.com/fundraiser' },
  ],
  created_at: '2023-01-01',
}

function race(id: string, name: string, date: string, sport: SportType, distance: string, time: string | null, extra: Partial<DbUserRace> = {}): DbUserRace {
  return {
    id, user_id: 'demo', race_name: name,
    race_date: date,
    city: 'Mumbai', country: 'India', sport, distance, distance_meters: null, net_time: time, gun_time: null, pace: null,
    bib_number: null, overall_position: null, category_position: null, category: null, photo_url: null,
    result_url: null, timing_platform: null, strava_activity_id: null,
    status: time ? 'completed' : 'upcoming', is_pb: false, pre_race_email_sent: false, post_race_email_sent: false,
    created_at: '2023-01-01', ...extra,
  }
}

/** The next Tata Mumbai Marathon, held on the third Sunday of January, so the countdown never runs out. */
function nextMumbaiMarathon(): string {
  const thirdSunday = (year: number) => {
    const firstWeekday = new Date(Date.UTC(year, 0, 1)).getUTCDay()
    return new Date(Date.UTC(year, 0, 15 + ((7 - firstWeekday) % 7))).toISOString().slice(0, 10)
  }
  const today = new Date().toISOString().slice(0, 10)
  const year = Number(today.slice(0, 4))
  return thirdSunday(year) >= today ? thirdSunday(year) : thirdSunday(year + 1)
}

const MUMBAI = 'https://tatamumbaimarathon.procam.in/'
const DELHI = 'https://vedantadelhihalfmarathon.procam.in/'
const HYROX = 'https://results.hyrox.com/'
const photo = (path: string) => `/race-fallbacks/${path}.jpg`

export function demoRaces(): DbUserRace[] {
  const today = new Date().toISOString().slice(0, 10)
  const races = [
    race('tata-mumbai-marathon', 'Tata Mumbai Marathon', nextMumbaiMarathon(), 'running', 'Marathon (42.2km)', null, { bib_number: '4217', result_url: MUMBAI, photo_url: photo('running/6') }),
    race('hyrox-bengaluru-2027', 'HYROX Bengaluru', '2027-05-19', 'hyrox', 'Singles', null, { city: 'Bengaluru', result_url: 'https://hyrox.com/event/hyrox-bengaluru/', photo_url: photo('hyrox/3') }),
    race('berlin-marathon-2027', 'Berlin Marathon', '2027-09-26', 'running', 'Marathon (42.2km)', null, { city: 'Berlin', country: 'Germany', result_url: 'https://www.bmw-berlin-marathon.com/en/', photo_url: photo('running/4') }),
    race('delhi-half-2026', 'Vedanta Delhi Half Marathon', '2026-10-18', 'running', 'Half Marathon (21.1km)', '01:31:48', { city: 'New Delhi', pace: '4:21/km', overall_position: '1212', category: 'M30-34', category_position: '238', bib_number: '11804', result_url: DELHI, photo_url: photo('running/5') }),
    race('hyrox-mumbai-2026', 'HYROX Mumbai', '2026-09-19', 'hyrox', 'Singles', '01:14:09', { category: 'M30-34', overall_position: '296', result_url: HYROX, photo_url: photo('hyrox/1') }),
    race('world-10k-2026', 'TCS World 10K Bengaluru', '2026-04-26', 'running', '10K', '00:41:22', { city: 'Bengaluru', pace: '4:08/km', result_url: 'https://tcsworld10k.procam.in/', photo_url: photo('running/1') }),
    race('dubai-marathon-2026', 'Dubai Marathon', '2026-02-01', 'running', 'Marathon (42.2km)', '03:22:41', { city: 'Dubai', country: 'UAE', pace: '4:48/km', result_url: 'https://www.dubaimarathon.org/', photo_url: photo('running/3') }),
    race('ironman-703-goa-2025', 'IRONMAN 70.3 Goa', '2025-11-09', 'triathlon', 'Ironman 70.3', '05:28:17', { city: 'Goa', result_url: 'https://www.ironman.com/races/im703-goa', photo_url: photo('triathlon/2') }),
    race('delhi-half-2025', 'Vedanta Delhi Half Marathon', '2025-10-12', 'running', 'Half Marathon (21.1km)', '01:37:30', { city: 'New Delhi', pace: '4:37/km', result_url: DELHI, photo_url: photo('running/9') }),
    race('hyrox-delhi-2025', 'HYROX Delhi', '2025-07-19', 'hyrox', 'Singles', '01:21:55', { city: 'New Delhi', result_url: HYROX, photo_url: photo('hyrox/3') }),
    race('east-coast-parkrun-2025', 'East Coast Park parkrun', '2025-06-14', 'running', '5K', '00:19:52', { city: 'Singapore', country: 'Singapore', pace: '3:58/km', photo_url: photo('running/10') }),
    race('tata-mumbai-marathon-2025', 'Tata Mumbai Marathon', '2025-01-19', 'running', 'Marathon (42.2km)', '03:58:12', { pace: '5:39/km', result_url: MUMBAI, photo_url: photo('running/7') }),
  ]
  // A fixture that has passed without a result would look like a mistake.
  return races.filter(r => r.status === 'completed' || r.race_date! >= today)
}

export const DEMO_PHOTOS: DbRacePhoto[] = []
