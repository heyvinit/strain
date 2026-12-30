import { parseThemeString, type PassportColorKey, type PassportTextureKey } from '@myrace/shared';

// React Native version of the web passport theme system. The web stores a
// "midnight:none" string; we parse it identically, then map to colors + a
// LinearGradient config that approximates the web's radial gradient.

export interface PassportColor {
  key: PassportColorKey;
  name: string;
  /** Approximation of the web's radial-gradient(ellipse at 18% 0%, ...) using LinearGradient.
   * Diagonal stops from top-left to bottom-right with the same color stops. */
  gradient: {
    colors: [string, string, string];
    locations: [number, number, number];
    start: { x: number; y: number };
    end: { x: number; y: number };
  };
  accent: string;
  cellBg: string;
  flagBorder: string;
  mrzBg: string;
  mrzBorder: string;
}

export const PASSPORT_COLORS: Record<PassportColorKey, PassportColor> = {
  midnight: {
    key: 'midnight', name: 'Midnight',
    gradient: {
      colors: ['#232323', '#0e0e0e', '#161616'],
      locations: [0, 0.55, 1],
      start: { x: 0.18, y: 0 }, end: { x: 0.82, y: 1 },
    },
    accent: '#FC4C02', cellBg: 'rgba(255,255,255,0.04)', flagBorder: '#0e0e0e',
    mrzBg: 'rgba(0,0,0,0.4)', mrzBorder: '#1e1e1e',
  },
  navy: {
    key: 'navy', name: 'Navy',
    gradient: {
      colors: ['#1a2a4a', '#0a0f1e', '#0d1630'],
      locations: [0, 0.55, 1],
      start: { x: 0.18, y: 0 }, end: { x: 0.82, y: 1 },
    },
    accent: '#5b8dee', cellBg: 'rgba(255,255,255,0.05)', flagBorder: '#0a0f1e',
    mrzBg: 'rgba(0,0,0,0.35)', mrzBorder: '#1a2a4a',
  },
  maroon: {
    key: 'maroon', name: 'Maroon',
    gradient: {
      colors: ['#3d1212', '#1a0808', '#220d0d'],
      locations: [0, 0.55, 1],
      start: { x: 0.18, y: 0 }, end: { x: 0.82, y: 1 },
    },
    accent: '#FC4C02', cellBg: 'rgba(255,255,255,0.05)', flagBorder: '#1a0808',
    mrzBg: 'rgba(0,0,0,0.4)', mrzBorder: '#2a1010',
  },
  obsidian: {
    key: 'obsidian', name: 'Obsidian',
    gradient: {
      colors: ['#1e1a2e', '#110f1a', '#16132a'],
      locations: [0, 0.55, 1],
      start: { x: 0.18, y: 0 }, end: { x: 0.82, y: 1 },
    },
    accent: '#a78bfa', cellBg: 'rgba(255,255,255,0.05)', flagBorder: '#110f1a',
    mrzBg: 'rgba(0,0,0,0.4)', mrzBorder: '#1e1a2e',
  },
  slate: {
    key: 'slate', name: 'Slate',
    gradient: {
      colors: ['#1c2634', '#0f1318', '#141c26'],
      locations: [0, 0.55, 1],
      start: { x: 0.18, y: 0 }, end: { x: 0.82, y: 1 },
    },
    accent: '#60a5fa', cellBg: 'rgba(255,255,255,0.05)', flagBorder: '#0f1318',
    mrzBg: 'rgba(0,0,0,0.35)', mrzBorder: '#1c2634',
  },
  forest: {
    key: 'forest', name: 'Forest',
    gradient: {
      colors: ['#1a3015', '#0a1208', '#0d1a0a'],
      locations: [0, 0.55, 1],
      start: { x: 0.18, y: 0 }, end: { x: 0.82, y: 1 },
    },
    accent: '#4ade80', cellBg: 'rgba(255,255,255,0.05)', flagBorder: '#0a1208',
    mrzBg: 'rgba(0,0,0,0.4)', mrzBorder: '#1a3015',
  },
};

export interface PassportTexture {
  key: PassportTextureKey;
  name: string;
}

export const PASSPORT_TEXTURES: Record<PassportTextureKey, PassportTexture> = {
  none: { key: 'none', name: 'Clean' },
  grid: { key: 'grid', name: 'Grid' },
  diagonal: { key: 'diagonal', name: 'Diagonal' },
  linen: { key: 'linen', name: 'Linen' },
};

export interface PassportThemeResolved {
  color: PassportColor;
  texture: PassportTexture;
  colorKey: PassportColorKey;
  textureKey: PassportTextureKey;
}

export function resolveTheme(colorKey: PassportColorKey, textureKey: PassportTextureKey): PassportThemeResolved {
  return {
    color: PASSPORT_COLORS[colorKey],
    texture: PASSPORT_TEXTURES[textureKey],
    colorKey,
    textureKey,
  };
}

export function resolveUserTheme(passport_theme: string | null | undefined): PassportThemeResolved {
  const { colorKey, textureKey } = parseThemeString(passport_theme);
  return resolveTheme(colorKey, textureKey);
}
