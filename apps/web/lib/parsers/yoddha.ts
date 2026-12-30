import axios from 'axios'
import type { ScrapeResult } from '../types'

const API = 'https://prod.api.theyoddharace.com/api/v1/participants/participant-timings-details/'

/** An athlete's scorecard: theyoddharace.com/ParticipantDetails?uuid=… */
export async function parseYoddha(url: string): Promise<ScrapeResult> {
  const id = new URL(url).searchParams.get('uuid')
  if (!id) {
    return { success: false, isLeaderboardPage: true, error: 'No scorecard in this link', hint: 'This link shows everyone’s results. Open your own scorecard there, then copy that link.' }
  }
  try {
    const { data } = await axios.get(API, { params: { participant_uuid: id }, timeout: 15000 })
    const time = String(data?.race_over_all_time ?? '')
    if (!data?.name || !/\d:\d\d/.test(time)) return { success: false, error: 'No finish time on this Yoddha scorecard yet.' }
    const date = String(data.event_date ?? '')
    const category = String(data.category ?? '')
    return {
      success: true,
      data: {
        raceName: ['The Yoddha Race', data.event_name, date.slice(0, 4)].filter(Boolean).join(' '),
        raceDate: date,
        runnerName: String(data.name),
        bibNumber: String(data.bib ?? ''),
        distance: /relay/i.test(category) ? 'Relay' : /doubles/i.test(category) ? 'Doubles' : 'Singles',
        netTime: time,
        overallPosition: data.over_all_rank ? String(data.over_all_rank) : undefined,
        categoryPosition: data.age_category_rank ? String(data.age_category_rank) : undefined,
        category: data.age_category ? String(data.age_category) : undefined,
        sport: 'hybrid',
        platform: 'The Yoddha Race',
      },
    }
  } catch {
    return { success: false, error: 'Could not fetch this Yoddha result. Please check the link.' }
  }
}
