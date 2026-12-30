import type { RaceEvent } from '../events'

// Where people look up their own result, for races we can't search ourselves.
// Every address is one the organiser links to. The first opens the latest
// edition's search; the second lists the other years, when that's another page.

const STS = 'https://sportstimingsolutions.in/results'

const PAGES: Record<string, [latest: string, years?: string]> = {
  'tata-mumbai-marathon': [STS],
  'delhi-half': [STS],
  'tcs-world-10k': [STS],
  'tata-steel-25k': [STS],
  'hyderabad-marathon': [STS],
  'bengaluru-marathon': [STS, 'https://bengalurumarathon.in/'],
  'chennai-marathon': ['https://www.thechennaimarathon.com/results.html'],
  'new-delhi-marathon': [STS],
  'kaveri-trail': ['https://app.racetime.in/results/list?race=kaveri-trail-marathon-2024', 'https://kaveritrailmarathon.com/'],
  'dubai-marathon': ['https://dubai.r.mikatiming.de/2026/', 'https://www.dubaimarathon.org/results-2026/'],
  'abu-dhabi-marathon': ['https://www.adnocabudhabimarathon.com/marathon/results/'],
  'hong-kong-marathon': ['https://www.hkmarathon.com/previous-results-and-certificates'],
  'osaka-marathon': ['https://www.osaka-marathon.com/2027/en/runner/certificate/'],
  'tokyo-marathon': ['https://www.marathon.tokyo/2026/result/index.php', 'https://www.marathon.tokyo/en/about/past/'],
  'sydney-marathon': ['https://www.multisportaustralia.com.au/races/sydney-marathon-2026', 'https://www.tcssydneymarathon.com/past-results'],
  'rome-marathon': ['https://api.endu.net/r/r/95571'],
  'barcelona-marathon': ['https://sportmaniacs.com/es/races/zurich-marato-barcelona-2026', 'https://zurichmaratobarcelona.es/en/i-am-a-runner/results/'],
  'valencia-marathon': ['https://www.valenciaciudaddelrunning.com/en/marathon/2026-marathon-ranking/'],
  'rotterdam-marathon': ['https://www.acn-timing.com/?lng=EN#/events/2158345620600500/ctx/20260411_rotterdam/cms/SUN'],
  'amsterdam-marathon': ['https://sporthive.com/events/s/e5066f0f-f66c-405f-9983-15fbf286ec7d', 'https://www.tcsamsterdammarathon.nl/deelnemers/uitslagen'],
  'vienna-marathon': ['https://www.vienna-marathon.com/?go=result&lang=en'],
  'berlin-marathon': ['https://berlin.r.mikatiming.com/2026/'],
  'frankfurt-marathon': ['https://www.frankfurt-marathon.com/en/results-2026/', 'https://www.frankfurt-marathon.com/en/information/results/'],
  'london-marathon': ['https://results.tcslondonmarathon.com/2026/', 'https://www.londonmarathonevents.co.uk/london-marathon/results'],
  'boston-marathon': ['https://boston.r.mikatiming.com/2026/', 'https://www.baa.org/races/boston-marathon/results/'],
  'chicago-marathon': ['https://results.chicagomarathon.com/2026/', 'https://www.chicagomarathon.com/results/'],
  'new-york-marathon': ['https://results.nyrr.org/'],
  'two-oceans': ['https://www.sportsplits.com/races/totalsports-two-oceans-marathon-2026', 'https://www.twooceansmarathon.org.za/ultra-marathon/#past-results'],
  'cape-town-marathon': ['https://www.sportsplits.com/races/sanlam-cape-town-marathon-2026/events/1/', 'https://capetownmarathon.com/2026-results/'],
  'comrades-marathon': ['https://results.finishtime.co.za/series.aspx?CId=35&RId=30204', 'https://comrades.com/race-info/historical-results'],
}

/** Empty when we don't know of a page with everyone's results (Ladakh only publishes its top ten). Never the race's homepage. */
export function resultPages(event: RaceEvent): { url?: string; years?: string } {
  if (event.sport === 'hyrox') return { url: 'https://results.hyrox.com/' }
  if (/(^|\.)ironman\.com\/races\/[\w-]+$/.test(event.url.replace(/^https:\/\//, ''))) return { url: `${event.url}/results` }
  if (event.url.includes('oceanmanswim.com')) return { url: 'https://results.oceanmanswim.com/eventos' }
  const [url, years] = PAGES[event.id] ?? []
  return { url, years }
}
