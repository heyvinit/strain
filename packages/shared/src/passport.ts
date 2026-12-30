// Pure logic for the passport — MRZ, country-to-flag, stats. No DOM, no React.
// Shared between web (apps/web) and mobile (apps/mobile).

// ─── DB types ─────────────────────────────────────────────────────────────────
// Mirror of public DB shapes. Kept here so packages/shared has no runtime deps
// on @supabase/supabase-js types.

export interface DbUserLite {
  id: string;
  username: string;
  name: string | null;
  avatar_url: string | null;
  city: string | null;
  country: string | null;
  passport_theme: string | null;
}

export type SportType = 'running' | 'hyrox' | 'triathlon' | 'ocr' | 'cycling' | 'other';

export interface DbUserRaceLite {
  id: string;
  race_name: string;
  race_date: string | null;
  city: string | null;
  country: string | null;
  sport: SportType;
  distance: string;
  net_time: string | null;
  status: 'upcoming' | 'completed';
}

// ─── MRZ (machine-readable zone, passport bottom strip) ──────────────────────

export function passportIssuedDate(now: Date = new Date()): string {
  return now
    .toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    .toUpperCase()
    .replace(' ', ''); // "MAR2026"
}

export function buildPassportMrz(username: string, now: Date = new Date()): string {
  const user42 = username.toUpperCase().replace(/_/g, '<');
  const date7 = passportIssuedDate(now);
  const prefix = `MYRACE<<${user42}`;
  const suffix = `ISSUED${date7}<<MYRACE.FYI`;
  const padLen = Math.max(0, 50 - prefix.length - suffix.length);
  return `${prefix}${'<'.repeat(padLen)}${suffix}`;
}

// ─── Country to flag emoji ────────────────────────────────────────────────────

export const COUNTRY_ISO_MAP: Record<string, string> = {
  // South Asia
  india: 'IN', in: 'IN',
  nepal: 'NP', np: 'NP',
  'sri lanka': 'LK', lk: 'LK',
  pakistan: 'PK', pk: 'PK',
  bangladesh: 'BD', bd: 'BD',
  // GCC / Middle East
  uae: 'AE', ae: 'AE', 'united arab emirates': 'AE', dubai: 'AE', 'abu dhabi': 'AE',
  'saudi arabia': 'SA', sa: 'SA', ksa: 'SA',
  qatar: 'QA', qa: 'QA',
  bahrain: 'BH', bh: 'BH',
  oman: 'OM', om: 'OM',
  kuwait: 'KW', kw: 'KW',
  // Asia-Pacific
  australia: 'AU', au: 'AU',
  'new zealand': 'NZ', nz: 'NZ',
  singapore: 'SG', sg: 'SG',
  malaysia: 'MY', my: 'MY',
  thailand: 'TH', th: 'TH',
  indonesia: 'ID', id: 'ID',
  philippines: 'PH', ph: 'PH',
  vietnam: 'VN', vn: 'VN',
  'hong kong': 'HK', hk: 'HK',
  china: 'CN', cn: 'CN',
  japan: 'JP', jp: 'JP',
  'south korea': 'KR', kr: 'KR', korea: 'KR',
  taiwan: 'TW', tw: 'TW',
  // Europe
  uk: 'GB', gb: 'GB', 'united kingdom': 'GB', england: 'GB', britain: 'GB',
  germany: 'DE', de: 'DE',
  france: 'FR', fr: 'FR',
  spain: 'ES', es: 'ES',
  italy: 'IT', it: 'IT',
  switzerland: 'CH', ch: 'CH',
  austria: 'AT', at: 'AT',
  netherlands: 'NL', nl: 'NL', holland: 'NL',
  belgium: 'BE', be: 'BE',
  sweden: 'SE', se: 'SE',
  norway: 'NO', no: 'NO',
  denmark: 'DK', dk: 'DK',
  finland: 'FI', fi: 'FI',
  portugal: 'PT', pt: 'PT',
  greece: 'GR', gr: 'GR',
  ireland: 'IE', ie: 'IE',
  'czech republic': 'CZ', cz: 'CZ', czechia: 'CZ',
  poland: 'PL', pl: 'PL',
  // Americas
  usa: 'US', us: 'US', 'united states': 'US', america: 'US',
  canada: 'CA', ca: 'CA',
  brazil: 'BR', br: 'BR',
  mexico: 'MX', mx: 'MX',
  argentina: 'AR', ar: 'AR',
  // Africa
  'south africa': 'ZA', za: 'ZA',
  kenya: 'KE', ke: 'KE',
  ethiopia: 'ET', et: 'ET',
  egypt: 'EG', eg: 'EG',
};

function isoToFlag(iso: string): string {
  return iso
    .toUpperCase()
    .split('')
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join('');
}

export function countryToFlag(country: string | null | undefined): string | null {
  if (!country) return null;
  const iso = COUNTRY_ISO_MAP[country.toLowerCase().trim()];
  return iso ? isoToFlag(iso) : null;
}

// ─── Passport stats (PBs across distances + sport categories) ────────────────

export interface PassportStats {
  completed: number;
  upcoming: number;
  countries: string[];
  pbs: { fm?: string; hm?: string; hyrox?: string; '10k'?: string; '5k'?: string };
}

function distanceCategory(d: string): string {
  const lower = d.toLowerCase();
  if (lower.includes('42') || (lower.includes('marathon') && !lower.includes('half'))) return 'fm';
  if (lower.includes('21') || lower.includes('half')) return 'hm';
  if (lower.includes('10')) return '10k';
  if (lower.includes('5')) return '5k';
  return 'other';
}

function timeToSecs(t: string | null): number {
  if (!t) return Infinity;
  const parts = t.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Infinity;
}

export function computePassportStats(races: DbUserRaceLite[]): PassportStats {
  const completed = races.filter((r) => r.status === 'completed');
  const upcoming = races.filter((r) => r.status === 'upcoming');
  const running = completed.filter((r) => !r.sport || r.sport === 'running');
  const hyrox = completed.filter((r) => r.sport === 'hyrox');

  const countrySet = new Set<string>();
  for (const r of races) {
    if (r.country?.trim()) countrySet.add(r.country.trim());
  }

  const best: Record<string, number> = {};
  const bestTime: Record<string, string> = {};
  for (const r of running) {
    if (!r.net_time) continue;
    const cat = distanceCategory(r.distance);
    const secs = timeToSecs(r.net_time);
    if (!best[cat] || secs < best[cat]) {
      best[cat] = secs;
      bestTime[cat] = r.net_time;
    }
  }

  let bestHyroxSecs = Infinity;
  let bestHyroxTime: string | undefined;
  for (const r of hyrox) {
    if (!r.net_time) continue;
    const secs = timeToSecs(r.net_time);
    if (secs < bestHyroxSecs) {
      bestHyroxSecs = secs;
      bestHyroxTime = r.net_time;
    }
  }

  return {
    completed: completed.length,
    upcoming: upcoming.length,
    countries: [...countrySet],
    pbs: {
      fm: bestTime['fm'],
      hm: bestTime['hm'],
      hyrox: bestHyroxTime,
      '10k': bestTime['10k'],
      '5k': bestTime['5k'],
    },
  };
}

export function formatRaceTime(t: string | null): string {
  if (!t) return '—';
  return t.replace(/^0(\d):/, '$1:');
}

// ─── Theme keys + serialization (color + texture stored as "midnight:none") ─

export type PassportColorKey = 'midnight' | 'navy' | 'maroon' | 'obsidian' | 'slate' | 'forest';
export type PassportTextureKey = 'none' | 'grid' | 'diagonal' | 'linen';

export const COLOR_KEYS: PassportColorKey[] = [
  'midnight', 'navy', 'maroon', 'obsidian', 'slate', 'forest',
];
export const TEXTURE_KEYS: PassportTextureKey[] = ['none', 'grid', 'diagonal', 'linen'];

const COLOR_KEY_SET = new Set<string>(COLOR_KEYS);
const TEXTURE_KEY_SET = new Set<string>(TEXTURE_KEYS);

export function parseThemeString(str: string | null | undefined): {
  colorKey: PassportColorKey;
  textureKey: PassportTextureKey;
} {
  if (!str) return { colorKey: 'midnight', textureKey: 'none' };
  const [c, t] = str.split(':');
  const colorKey: PassportColorKey = COLOR_KEY_SET.has(c) ? (c as PassportColorKey) : 'midnight';
  const textureKey: PassportTextureKey =
    t && TEXTURE_KEY_SET.has(t) ? (t as PassportTextureKey) : 'none';
  return { colorKey, textureKey };
}

export function buildThemeString(colorKey: PassportColorKey, textureKey: PassportTextureKey): string {
  return `${colorKey}:${textureKey}`;
}
