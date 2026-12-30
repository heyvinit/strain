// Matching for race search: whole words, short forms, then likely misspellings.

/** What people call these races or cities, beyond the official name. */
export const SHORT_FORMS: Record<string, string> = {
  // By race
  'tata-mumbai-marathon': 'TMM SCMM Bombay BOM',
  'tcs-world-10k': 'TW10K TCS10K W10K',
  'tata-steel-25k': 'TSK TSK25 TSK25K TSW25K Calcutta CCU',
  'delhi-half': 'VDHM ADHM DHM',
  'new-delhi-marathon': 'NDM Dilli NDLS',
  'bengaluru-marathon': 'WBM BLR',
  'hyderabad-marathon': 'NHM AHM HYD',
  'ladakh-marathon': 'LM Leh Ladhak Khardungla KC SRU',
  'auroville-marathon': 'Pondy Puducherry',
  'chennai-marathon': 'FCM TWCM Madras MAA',
  'kaveri-trail': 'KTM Cauvery',
  'london-marathon': 'TLM LDN VLM',
  'new-york-marathon': 'NYC NYCM TCSNYC',
  'boston-marathon': 'BAA',
  'berlin-marathon': 'BMW',
  'comrades-marathon': 'Comrade Pietermaritzburg PMB',
  'two-oceans': 'TTOM TOM 2 Oceans',
  'cape-town-marathon': 'CTM SCTM',
  'hong-kong-marathon': 'HKM HK',
  'dubai-marathon': 'DXB SCDM',
  'abu-dhabi-marathon': 'ADM AUH',
}

const CITY_FORMS: Record<string, string> = {
  bengaluru: 'BLR Bangalore Banglore', noida: 'Delhi NCR', chennai: 'Madras', ahmedabad: 'Amdavad AMD Gujarat', gurugram: 'Gurgaon Delhi NCR', 'greater noida': 'Delhi NCR', ghaziabad: 'Delhi NCR', faridabad: 'Delhi NCR',
  'new delhi': 'Dilli', mumbai: 'Bombay', 'navi mumbai': 'Bombay', kolkata: 'Calcutta', mysuru: 'Mysore', mangaluru: 'Mangalore', kochi: 'Cochin Ernakulam Kerala',
  kozhikode: 'Calicut Kerala', thiruvananthapuram: 'Trivandrum TVM Kerala', visakhapatnam: 'Vizag', puducherry: 'Pondicherry Pondy', belagavi: 'Belgaum',
  'chhatrapati sambhajinagar': 'Aurangabad', prayagraj: 'Allahabad', shimla: 'Simla Himachal', manali: 'Himachal', leh: 'Ladakh', ooty: 'Udhagamandalam Nilgiris',
  panaji: 'Goa Panjim', coorg: 'Kodagu Madikeri', shillong: 'Meghalaya', gangtok: 'Sikkim', hyderabad: 'HYD Telangana', pune: 'Poona', vadodara: 'Baroda',
  london: 'LDN', 'new york': 'NYC', singapore: 'SG SIN', 'hong kong': 'HK', bangkok: 'BKK', 'los angeles': 'LA',
}

const SPORT_FORMS: Record<string, string> = { hyrox: 'hirox hyrocks hirocks hyroks highrox', hybrid: 'yodha yodhha yoddah fitness hybrid', triathlon: 'tri triathlon IM', swimming: 'swimming swimmer open water OWS', cycling: 'cycling cycle cyclothon bike ride', ocr: 'OCR DC obstacle course mud devilslayer' }

const SKIP = new Set(['the', 'in', 'of', 'at', 'to', 'a', 'and', 'race', 'event'])

export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const words = (s: string) => plain(s).replace(/\bd['’]/g, '').replace(/['’`]/g, '').split(/[^a-z0-9.]+/).filter(Boolean)

/** "New York" → "newyork", for names typed without the space. */
const pairs = (list: string[]) => list.slice(1).map((w, i) => list[i] + w)

interface Searchable { id: string; name: string; sport: string; city: string; country: string; aliases?: string; categories: { label: string }[] }

export interface Entry<T> {
  event: T
  name: string[]
  all: string[]
  /** "tmm" and "tatamumbaimarathon": matched as one piece. */
  initials: string
  joined: string
}

export function indexEvent<T extends Searchable>(event: T): Entry<T> {
  const name = words(event.name)
  const extra = [SHORT_FORMS[event.id], CITY_FORMS[plain(event.city)], SPORT_FORMS[event.sport], event.aliases]
  if (/70\.3/.test(event.name)) extra.push('half 703 im703')
  else if (event.sport === 'triathlon' && /ironman/i.test(event.name)) extra.push('full 140.6')
  return {
    event, name,
    all: [...new Set([...name, ...pairs(name), ...pairs(words(event.city)), ...pairs(words(event.country)), ...words([event.city, event.country, ...extra.filter(Boolean), ...event.categories.map(c => c.label)].join(' '))])],
    initials: name.map(w => w[0]).join(''),
    joined: name.join(''),
  }
}

/** Edits needed to turn one word into another; swapped neighbours count as one. */
export function editDistance(a: string, b: string): number {
  let before: number[] = []
  let last = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1)
    }
    before = last
    last = row
  }
  return last[b.length]
}

/** How far a typed word is from a real one, or null when it's too far to be a slip. */
function slip(typed: string, word: string): number | null {
  if (word.startsWith(typed)) return 0
  // Short words and numbers are too easily mistaken for another race
  if (typed.length < 5 || word.length < 5 || /\d/.test(typed + word) || typed[0] !== word[0]) return null
  const allowed = typed.length >= 7 ? 2 : 1
  // Still typing: compare with the start of longer words too
  const starts = typed.length >= 7 && word.length > typed.length ? [word, word.slice(0, typed.length), word.slice(0, typed.length + 1)] : [word]
  const distance = Math.min(...starts.map(w => editDistance(typed, w)))
  return distance <= allowed ? distance : null
}

const sum = (n: number[]) => n.reduce((a, b) => a + b, 0)

/** Best first. `guess` means nothing matched as typed, so these are likely misspellings. */
export function match<T>(index: Entry<T>[], query: string): { hits: { event: T; score: number }[]; guess: boolean } {
  const typed = words(query.replace(/\b(iron|ocean)\s+m[ae]n/gi, '$1man')).filter(w => !/^20\d\d$/.test(w))
  const wanted = typed.filter(w => !SKIP.has(w))
  if (wanted.length === 0) return { hits: [], guess: false }
  const joined = typed.join('')

  const hits = index.flatMap(({ event, name, all, initials, joined: full }) => {
    if (joined.length >= 3 && joined === initials) return [{ event, score: 10 }]
    if (wanted.every(w => all.some(a => a.startsWith(w)))) {
      return [{ event, score: sum(wanted.map(w => (name.includes(w) ? 2 : name.some(n => n.startsWith(w)) ? 1.5 : all.includes(w) ? 1 : 0))) }]
    }
    return joined.length >= 5 && full.includes(joined) ? [{ event, score: 1 }] : []
  })
  if (hits.length > 0) return { hits, guess: false }

  const near = index.flatMap(({ event, name, all }) => {
    const slips = wanted.map(w => {
      const found = all.flatMap(a => { const s = slip(w, a); return s === null ? [] : [s + (name.includes(a) ? 0 : 0.5)] })
      return found.length ? Math.min(...found) : null
    })
    return slips.includes(null) ? [] : [{ event, score: -sum(slips as number[]) }]
  })
  const best = Math.max(...near.map(n => n.score))
  return { hits: near.filter(n => n.score >= best - 1), guess: true }
}
