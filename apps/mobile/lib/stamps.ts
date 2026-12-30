import type { SportType } from '@myrace/shared';

// Per-sport stamp accent + glyph path (centered in a 100x100 viewBox).
// Glyphs are simplified silhouettes so they read clearly at small sizes.

export interface SportStamp {
  label: string;
  accent: string;
  /** SVG path centered in a 100x100 viewBox, fill color = currentColor. */
  glyph: string;
}

export const SPORT_STAMPS: Record<SportType, SportStamp> = {
  running: {
    label: 'RUN',
    accent: '#FC4C02',
    // Stylized running figure
    glyph:
      'M62 18a8 8 0 11-16 0 8 8 0 0116 0zM37 76l8-20-5-7c-2-3-1-7 2-9l13-8c4-2 8 0 9 4l3 10 9 4c4 2 5 6 3 9-2 4-7 4-10 2l-7-3-4 8 11 14c2 3 1 7-2 9s-7 1-9-2l-12-16-6 13c-1 4-5 6-9 4-3-2-5-6-4-9z',
  },
  hyrox: {
    label: 'HYROX',
    accent: '#F2A23A',
    // Kettlebell silhouette
    glyph:
      'M50 14c-9 0-16 6-16 14 0 4 2 7 4 9-9 4-15 12-15 22 0 14 12 24 27 24s27-10 27-24c0-10-6-18-15-22 2-2 4-5 4-9 0-8-7-14-16-14zm0 8c5 0 8 3 8 6s-3 6-8 6-8-3-8-6 3-6 8-6z',
  },
  triathlon: {
    label: 'TRI',
    accent: '#5b8dee',
    // Three intersecting circles (swim/bike/run)
    glyph:
      'M30 38a12 12 0 1124 0 12 12 0 01-24 0zm16 0a12 12 0 1124 0 12 12 0 01-24 0zm-8 24a12 12 0 1124 0 12 12 0 01-24 0z',
  },
  ocr: {
    label: 'OCR',
    accent: '#4ade80',
    // Mountain peaks
    glyph:
      'M14 76L34 36l16 24 14-30 22 46H14z',
  },
  cycling: {
    label: 'BIKE',
    accent: '#a78bfa',
    // Two wheels + frame
    glyph:
      'M26 72a14 14 0 1128 0 14 14 0 01-28 0zm20 0a6 6 0 11-12 0 6 6 0 0112 0zm0 0L60 36l-6-12h-8m20 0l8 14-12 32 22 4a14 14 0 11-2 8l-22-4 12-32-6-22h-12l4 8h12',
  },
  other: {
    label: 'RACE',
    accent: '#60a5fa',
    // Flag
    glyph:
      'M30 14h6v72h-6zm6 4h44l-8 14 8 14H36z',
  },
};

// Deterministic stamp rotation per race id (range -4 to +4 degrees).
export function stampRotationFor(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return ((hash % 80) - 40) / 10; // -4.0 to +4.0
}

export function shortStampDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const mon = d
    .toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })
    .toUpperCase();
  return `${day} ${mon} ${d.getUTCFullYear()}`;
}
