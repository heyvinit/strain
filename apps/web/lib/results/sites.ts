import type { RaceEvent } from '../events'

// Where people look up their own result, for races we can't search ourselves.
// Every address is one the organiser links to. The first opens the latest
// edition's search; the second lists the other years, when that's another page.

const STS = 'https://sportstimingsolutions.in/results'

const IFINISH = 'https://ifinish.in/eventresult/result-'
const TUFFMAN = 'https://www.tuffmanindia.com/results.html'
const HELL = 'https://thehellrace.com/the-hell-race'
const BERGMAN = 'https://bergmantri.com/results'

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
  'tuffman-half-marathon-delhi': [`${IFINISH}Tuffman-Half-Marathon-Delhi-2026`, TUFFMAN],
  'tuffman-shimla-ultra-half-marathon-mashobra': [`${IFINISH}Tuffman%20Shimla%20Ultra%20%26%20Half%20Marathon%20Mashobra%20(10th%20Edition)`, TUFFMAN],
  'tuffman-gurugram-half-marathon': [`${IFINISH}Tuffman-Gurugram-Half-Marathon-2026`, TUFFMAN],
  'tuffman-24-hours-stadium-run-new-delhi': [`${IFINISH}Tuffman-24-Hours-Stadium-Run-New-Delhi-2026`, TUFFMAN],
  'tuffman-bengaluru-half-marathon': [`${IFINISH}Tuffman-Bengaluru-Half-Marathon-2026`, TUFFMAN],
  'tuffman-global-10k-new-delhi': [`${IFINISH}Tuffman-Global-10K-New-Delhi`, TUFFMAN],
  'tuffman-chandigarh-half-marathon': [`${IFINISH}Tuffman-Chandigarh-Half-Marathon-2025`, TUFFMAN],
  'tuffman-beach-ultra-half-marathon-goa': [`${IFINISH}Tuffman-Beach-Ultra-and-Half-Marathon-Goa-2024`, TUFFMAN],
  'tuffman-kasauli-hills-half-marathon': [`${IFINISH}Tuffman-Kasauli-Hills-Half-Marathon-2023`, TUFFMAN],
  'tuffman-jaipur-10k': [`${IFINISH}Tuffman-Jaipur-10K-2nd-Edition`, TUFFMAN],
  'tuffman-island-ultra-half-marathon-andaman': [`${IFINISH}TUFFMAN-ISLAND-ULTRA-AND-HALF-MARATHON-ANDAMAN-2024`, TUFFMAN],
  'tuffman-tri-113-chandigarh': [TUFFMAN],
  'tuffman-leh-ultra': [TUFFMAN],
  'tuffman-manali-ultra': [TUFFMAN],
  'tuffman-jaisalmer-desert-ultra': [TUFFMAN],
  'bergman-triathlon-ozar-pune': [BERGMAN],
  'bergman-triathlon-bengaluru': [BERGMAN],
  'bergman-triathlon-kolhapur': [BERGMAN],
  'bergman-triathlon-mysuru': [BERGMAN],
  'red-stone-ultra': [`${HELL}/red-stone-ultra/rsu-2025-results/`],
  'the-buddha-trails': [`${HELL}/the-buddha-trails/the-buddha-trails-2025-results/`],
  'bir-running-festival': [`${HELL}/bir-running-festival/bir-running-festival-2025-results/`],
  'great-himalayan-running-festival': [`${HELL}/great-himalayan-running-festival/results/`],
  'solang-skyultra': [`${HELL}/solang-sky-ultra/results/`],
  'goa-ultra': [`${IFINISH}HELL%20RACE%20GOA%20ULTRA%202026`],
  'malnad-ultra': ['https://myraceindia.com/overall/2026/Tekion%20Malnad%20Ultra%202026'],
  'tour-of-thekkady': ['https://www.tourofthekkady.com/result2025'],
  'hcl-cyclothon-noida': ['https://hclcyclothon.com/noida-result-2026/'],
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

/** UTMB World Series sites that keep results somewhere other than /runners/results; empty when they have no such page. */
const UTMB: Record<string, string> = {
  dajingmen: '',
  mallorca: '',
  mogan: '',
  'mount-yun': '',
  quito: '',
  shudao: '',
  tenerife: '',
  valdaran: '',
  xiamen: '',
  xtrail: '',
  verbier: 'race-results',
  eiger: 'races-info/runners/results',
  julianalps: 'races-runners/results',
  transjeju: 'races-runners/results',
  alsace: 'races-runners/runners/results',
  istria: 'races-runners/runners/results',
  lavaredo: 'races-runners/runners/results',
  mozart: 'races-runners/runners/results',
  mut: 'races-runners/runners/results',
  'puerto-vallarta': 'races-runners/runners/results',
  translantau: 'races-runners/runners/results',
  amazean: 'results',
  aspensnowmass: 'results',
  chattanooga: 'results',
  chiangmai: 'results',
  desertrats: 'results',
  eryri: 'results',
  gauja: 'results',
  grindstone: 'results',
  kodiak: 'results',
  montblanc: 'results',
  nice: 'results',
  pacifictrails: 'results',
  paraty: 'results',
  rothrock: 'results',
  'saint-jacques': 'results',
  snowbasin: 'results',
  speedgoat: 'results',
  whistler: 'results',
  wildstrubel: 'results',
}

/** Empty when we don't know of a page with everyone's results (Ladakh only publishes its top ten). Never the race's homepage. */
export function resultPages(event: RaceEvent): { url?: string; years?: string } {
  if (event.sport === 'hyrox') return { url: 'https://results.hyrox.com/' }
  if (/(^|\.)ironman\.com\/races\/[\w-]+$/.test(event.url.replace(/^https:\/\//, ''))) return { url: `${event.url}/results` }
  if (event.url.includes('oceanmanswim.com')) return { url: 'https://results.oceanmanswim.com/eventos' }
  const utmb = event.url.match(/^https:\/\/([\w-]+)\.utmb\.world$/)?.[1]
  if (utmb) {
    const path = UTMB[utmb] ?? 'runners/results'
    return path ? { url: `${event.url}/${path}` } : {}
  }
  const [url, years] = PAGES[event.id] ?? []
  return { url, years }
}
