// Country name → flag emoji via ISO 3166-1 alpha-2
const COUNTRY_MAP: Record<string, string> = {
  // South Asia
  'india': 'IN', 'in': 'IN',
  'nepal': 'NP', 'np': 'NP',
  'sri lanka': 'LK', 'lk': 'LK',
  'pakistan': 'PK', 'pk': 'PK',
  'bangladesh': 'BD', 'bd': 'BD',
  // GCC / Middle East
  'uae': 'AE', 'ae': 'AE', 'united arab emirates': 'AE', 'dubai': 'AE', 'abu dhabi': 'AE',
  'saudi arabia': 'SA', 'sa': 'SA', 'ksa': 'SA',
  'qatar': 'QA', 'qa': 'QA',
  'bahrain': 'BH', 'bh': 'BH',
  'oman': 'OM', 'om': 'OM',
  'kuwait': 'KW', 'kw': 'KW',
  // Asia-Pacific
  'australia': 'AU', 'au': 'AU',
  'new zealand': 'NZ', 'nz': 'NZ',
  'singapore': 'SG', 'sg': 'SG',
  'malaysia': 'MY', 'my': 'MY',
  'thailand': 'TH', 'th': 'TH',
  'indonesia': 'ID', 'id': 'ID',
  'philippines': 'PH', 'ph': 'PH',
  'vietnam': 'VN', 'vn': 'VN',
  'hong kong': 'HK', 'hk': 'HK',
  'china': 'CN', 'cn': 'CN',
  'japan': 'JP', 'jp': 'JP',
  'south korea': 'KR', 'kr': 'KR', 'korea': 'KR',
  'taiwan': 'TW', 'tw': 'TW',
  // Europe
  'uk': 'GB', 'gb': 'GB', 'united kingdom': 'GB', 'england': 'GB', 'britain': 'GB',
  'germany': 'DE', 'de': 'DE',
  'france': 'FR', 'fr': 'FR',
  'spain': 'ES', 'es': 'ES',
  'italy': 'IT', 'it': 'IT',
  'switzerland': 'CH', 'ch': 'CH',
  'austria': 'AT', 'at': 'AT',
  'netherlands': 'NL', 'nl': 'NL', 'holland': 'NL',
  'belgium': 'BE', 'be': 'BE',
  'sweden': 'SE', 'se': 'SE',
  'norway': 'NO', 'no': 'NO',
  'denmark': 'DK', 'dk': 'DK',
  'finland': 'FI', 'fi': 'FI',
  'portugal': 'PT', 'pt': 'PT',
  'greece': 'GR', 'gr': 'GR',
  'ireland': 'IE', 'ie': 'IE',
  'czech republic': 'CZ', 'cz': 'CZ', 'czechia': 'CZ',
  'poland': 'PL', 'pl': 'PL',
  // Americas
  'usa': 'US', 'us': 'US', 'united states': 'US', 'america': 'US',
  'canada': 'CA', 'ca': 'CA',
  'brazil': 'BR', 'br': 'BR',
  'mexico': 'MX', 'mx': 'MX',
  'argentina': 'AR', 'ar': 'AR',
  // Africa
  'south africa': 'ZA', 'za': 'ZA',
  'kenya': 'KE', 'ke': 'KE',
  'ethiopia': 'ET', 'et': 'ET',
  'egypt': 'EG', 'eg': 'EG',
}

function isoToFlag(iso: string): string {
  return iso.toUpperCase().split('').map(c =>
    String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)
  ).join('')
}

export function countryToFlag(country: string | null): string | null {
  if (!country) return null
  const iso = COUNTRY_MAP[country.toLowerCase().trim()]
  return iso ? isoToFlag(iso) : null
}
