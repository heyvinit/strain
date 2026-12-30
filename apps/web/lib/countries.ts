import type { DbUserRace } from './supabase'

/** Names people type that differ from the official one. */
const ALIASES: Record<string, string> = {
  uae: 'AE', emirates: 'AE', ksa: 'SA', uk: 'GB', 'great britain': 'GB', britain: 'GB', england: 'GB', scotland: 'GB', wales: 'GB',
  'northern ireland': 'GB', usa: 'US', america: 'US', 'united states of america': 'US', korea: 'KR', 'republic of korea': 'KR',
  holland: 'NL', 'the netherlands': 'NL', 'czech republic': 'CZ', turkey: 'TR', turkiye: 'TR', 'hong kong sar china': 'HK', 'hong kong': 'HK', macau: 'MO', burma: 'MM',
  bharat: 'IN', 'viet nam': 'VN', russia: 'RU',
}

const names = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' })
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/['’`.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

let codes: Map<string, string> | undefined
/** "UAE", "United Arab Emirates" and "ae" are all "AE". */
function isoOf(country: string): string | undefined {
  if (!codes) {
    codes = new Map()
    const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
    // Backwards, so a retired code never replaces the one in use
    for (const code of letters.flatMap(a => letters.map(b => a + b)).filter(c => !/^(EU|EZ|UN|ZZ|XA|XB|QO|UK|SU|DD|FX|YU|TP|ZR|BU|NH|DY|HV|RH|VD|YD|AN|CS|NT)$/.test(c))) {
      const name = names.of(code)
      if (name) codes.set(plain(name), code).set(code.toLowerCase(), code)
    }
    for (const [alias, code] of Object.entries(ALIASES)) codes.set(alias, code)
  }
  return codes.get(plain(country))
}

/** Where races are held, for races saved without a country. Leaves out names shared by well-known places elsewhere. */
const PLACES: Record<string, string> = {
  IN: 'mumbai|bombay|navi mumbai|thane|pune|nagpur|nashik|satara|kolhapur|goa|delhi|new delhi|noida|gurgaon|gurugram|faridabad|ghaziabad|lucknow|kanpur|agra|varanasi|jaipur|udaipur|jodhpur|jaisalmer|chandigarh|ludhiana|amritsar|shimla|manali|solang|dharamshala|dehradun|rishikesh|nainital|ladakh|leh|srinagar|kashmir|bengaluru|bangalore|mysore|mysuru|mangalore|mangaluru|hampi|coorg|chennai|coimbatore|madurai|auroville|pondicherry|puducherry|ooty|kochi|cochin|kerala|trivandrum|thiruvananthapuram|munnar|wayanad|vizag|visakhapatnam|vijayawada|telangana|kolkata|calcutta|darjeeling|siliguri|guwahati|shillong|bhubaneswar|puri|ranchi|patna|raipur|bhopal|indore|ahmedabad|surat|vadodara|baroda|rajkot|gujarat|kutch|punjab|rajasthan|maharashtra|karnataka|tamil nadu|uttarakhand|himachal|india',
  US: 'new york|nyc|nyrr|brooklyn|bronx|manhattan|staten island|boston|chicago|los angeles|san francisco|san diego|san jose|las vegas|seattle|houston|dallas|austin|denver|philadelphia|miami|orlando|atlanta|honolulu|hawaii|kona|minneapolis|twin cities|washington dc|marine corps|big sur|california|texas|florida|colorado|chattanooga|lake placid|usa|united states',
  GB: 'london|edinburgh|glasgow|great north run|great manchester|cardiff|leeds|loch ness|united kingdom|scotland',
  AE: 'dubai|abu dhabi|sharjah|ras al khaimah|rak half|ajman|uae',
  SG: 'singapore', TH: 'bangkok|phuket|chiang mai|pattaya|krabi|bangsaen|buriram|thailand', HK: 'hong kong', TW: 'taipei|taiwan',
  MY: 'kuala lumpur|penang|langkawi|desaru|kota kinabalu|putrajaya|malaysia', ID: 'jakarta|bali|borobudur|bintan|indonesia',
  PH: 'manila|cebu|davao|subic bay|philippines', VN: 'hanoi|ho chi minh|saigon|da nang|danang|ha long|vietnam', KH: 'angkor|siem reap|phnom penh|cambodia',
  JP: 'tokyo|osaka|kyoto|nagoya|hokkaido|fukuoka|okinawa|mt fuji|mount fuji|japan', KR: 'seoul|busan|incheon|jeju|south korea', CN: 'beijing|shanghai|guangzhou|shenzhen|great wall|china',
  AU: 'sydney|melbourne|brisbane|gold coast|adelaide|hobart|canberra|cairns|busselton|port macquarie|city2surf|australia', NZ: 'auckland|queenstown|christchurch|dunedin|rotorua|taupo|new zealand',
  NP: 'kathmandu|pokhara|nepal', LK: 'colombo|sri lanka', BD: 'dhaka|bangladesh', BT: 'thimphu|bhutan', MV: 'maldives', PK: 'karachi|lahore|islamabad|pakistan',
  QA: 'doha|qatar', OM: 'muscat|salalah|oman', SA: 'riyadh|jeddah|saudi arabia', BH: 'bahrain', KW: 'kuwait', IL: 'tel aviv|jerusalem', TR: 'istanbul|antalya|cappadocia|turkey|turkiye',
  DE: 'berlin|frankfurt|hamburg|munich|cologne|germany', FR: 'paris|marseille|lyon|chamonix|mont blanc|utmb|france', ES: 'barcelona|madrid|seville|sevilla|malaga|lanzarote|mallorca|spain',
  IT: 'rome|milan|milano|florence|venice|venezia|cervia|italy|italia', NL: 'amsterdam|rotterdam|netherlands', BE: 'brussels|antwerp|belgium', PT: 'lisbon|lisboa|porto|cascais|algarve|portugal',
  CH: 'zurich|jungfrau|lausanne|thun|switzerland', AT: 'vienna|wien|klagenfurt|austria', DK: 'copenhagen|denmark', SE: 'stockholm|gothenburg|kalmar|sweden', NO: 'oslo|bergen|tromso|norway',
  FI: 'helsinki|finland', IS: 'reykjavik|iceland', IE: 'dublin|cork|ireland', GR: 'athens|greece', CZ: 'prague|czechia', PL: 'warsaw|krakow|poland', HU: 'budapest|hungary', EE: 'tallinn|estonia', LV: 'riga|latvia', HR: 'zagreb|croatia', MT: 'malta', CY: 'cyprus',
  CA: 'toronto|vancouver|ottawa|montreal|calgary|mont tremblant|canada', MX: 'mexico city|cancun|cozumel|monterrey', BR: 'rio de janeiro|sao paulo|florianopolis|brazil', AR: 'buenos aires|argentina', CL: 'pucon|chile', PE: 'lima|machu picchu|peru',
  ZA: 'comrades|two oceans|cape town|durban|johannesburg|pretoria|south africa', KE: 'nairobi|mombasa|lewa|kenya', ET: 'addis ababa|great ethiopian run|ethiopia', TZ: 'kilimanjaro|zanzibar|tanzania', MA: 'marrakech|casablanca|marathon des sables|morocco', EG: 'cairo|luxor|egypt', MU: 'mauritius',
}
// Longest first, so "Mexico City" is read before a shorter name inside it
const PLACE_LIST = Object.entries(PLACES).flatMap(([iso, list]) => list.split('|').map(place => [` ${place} `, iso] as const)).sort((a, b) => b[0].length - a[0].length)

const placeIso = (text: string) => PLACE_LIST.find(([place]) => ` ${plain(text)} `.includes(place))?.[1]

/** Timing companies that only time races at home. */
function siteIso(url: string | null): string | undefined {
  const host = url?.match(/^https?:\/\/([^/:]+)/i)?.[1].toLowerCase() ?? ''
  if (/(^|\.)nyrr\.org$/.test(host)) return 'US'
  return /\.in$|(^|\.)(myraceindia|theyoddharace|edifysports|runizen)\.com$/.test(host) ? 'IN' : undefined
}

/** The country a race was in: what the athlete saved, or what its name or timing site tells us. */
export function raceCountry(race: Pick<DbUserRace, 'country' | 'city' | 'race_name' | 'result_url'>): string | null {
  const iso = (race.country && (isoOf(race.country) ?? placeIso(race.country)))
    || placeIso(race.city ?? '') || placeIso(race.race_name) || siteIso(race.result_url)
  return iso ? names.of(iso) ?? null : null
}

export function countryToFlag(country: string | null): string | null {
  const iso = country && isoOf(country)
  return iso ? String.fromCodePoint(...[...iso].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : null
}
