import Storage from 'expo-sqlite/kv-store';

/** Colour roles: `black` is the page, `white` the strongest foreground (text and fills on top of it). */
const dark = {
  /** Ember: the one accent. Primary actions, the selection, the number that matters. */
  accent: '#ff7a5c',
  accentMuted: 'rgba(255, 122, 92, 0.12)',
  accentSoft: 'rgba(255, 122, 92, 0.24)',
  white: '#efe9de',
  black: '#161513',
  surface: '#1c1a18',
  surfaceRaised: '#262421',
  surfaceBorder: 'rgba(239, 233, 222, 0.09)',
  textPrimary: '#efe9de',
  textSecondary: '#aaa398',
  textTertiary: '#8a847a',
  heatEmpty: 'rgba(239, 233, 222, 0.06)',
  heatLow: 'rgba(255, 122, 92, 0.2)',
  heatMid: 'rgba(255, 122, 92, 0.45)',
  heatHigh: 'rgba(255, 122, 92, 0.8)',

  /** Card / sheet surfaces: flat paper steps with a hairline, no glow. */
  card: '#1c1a18',
  cardPressed: '#262421',
  sheet: '#1c1a18',
  chip: 'rgba(239, 233, 222, 0.07)',
  divider: 'rgba(239, 233, 222, 0.08)',
  field: '#262421',

  /** Depth on dark comes from surface steps and hairlines; the hero card alone floats. */
  heroShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
};

export type Palette = Record<keyof typeof dark, string>;

const light: Palette = {
  accent: '#c23e22',
  accentMuted: 'rgba(194, 62, 34, 0.08)',
  accentSoft: 'rgba(194, 62, 34, 0.18)',
  white: '#1f1b16',
  black: '#f7f5f1',
  surface: '#ffffff',
  surfaceRaised: '#efece6',
  surfaceBorder: 'rgba(31, 27, 22, 0.09)',
  textPrimary: '#1f1b16',
  textSecondary: '#5e554a',
  textTertiary: '#7b7266',
  heatEmpty: 'rgba(31, 27, 22, 0.05)',
  heatLow: 'rgba(194, 62, 34, 0.18)',
  heatMid: 'rgba(194, 62, 34, 0.42)',
  heatHigh: 'rgba(194, 62, 34, 0.75)',
  card: '#ffffff',
  cardPressed: '#efece6',
  sheet: '#ffffff',
  chip: 'rgba(31, 27, 22, 0.05)',
  divider: 'rgba(31, 27, 22, 0.08)',
  field: '#efece6',
  heroShadow: '0 8px 24px rgba(31, 27, 22, 0.08), 0 1px 2px rgba(31, 27, 22, 0.05)',
};

const midnight: Palette = {
  accent: '#e6ecff',
  accentMuted: 'rgba(180, 200, 255, 0.1)',
  accentSoft: 'rgba(180, 200, 255, 0.22)',
  white: '#f2f5ff',
  black: '#0b1020',
  surface: '#10172a',
  surfaceRaised: '#151d33',
  surfaceBorder: 'rgba(180, 200, 255, 0.1)',
  textPrimary: '#e8edff',
  textSecondary: '#9aa6c4',
  textTertiary: '#66718f',
  heatEmpty: 'rgba(180, 200, 255, 0.06)',
  heatLow: 'rgba(180, 200, 255, 0.14)',
  heatMid: 'rgba(180, 200, 255, 0.3)',
  heatHigh: 'rgba(180, 200, 255, 0.5)',
  card: '#131b30',
  cardPressed: '#1a2340',
  sheet: '#0f1628',
  chip: 'rgba(180, 200, 255, 0.08)',
  divider: 'rgba(180, 200, 255, 0.08)',
  field: '#18213a',
  heroShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
};

export const PALETTES = {dark, light, midnight} as const;
export type PaletteName = keyof typeof PALETTES;
export const PALETTE_LABELS: Record<PaletteName, string> = {dark: 'Dark', light: 'Light', midnight: 'Midnight'};

const THEME_KEY = 'appearance.theme';
const saved = Storage.getItemSync(THEME_KEY) as PaletteName | null;
export const initialPalette: PaletteName = saved && saved in PALETTES ? saved : 'dark';

/**
 * The current palette. Read at render time everywhere, so switching swaps its values in place and the app
 * remounts (see themeStore). Set before the first render from the saved choice.
 */
export const designTokens: Palette = {...PALETTES[initialPalette]};

export function applyPalette(name: PaletteName): void {
  Object.assign(designTokens, PALETTES[name]);
  Storage.setItemSync(THEME_KEY, name);
}

/** Corner radii used across the redesigned surfaces. */
export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

/** Shared type ramp for the redesigned screens. */
export const typeScale = {
  screenTitle: { fontSize: 17, fontWeight: '600' as const },
  itemTitle: { fontSize: 20, fontWeight: '600' as const },
  sheetTitle: { fontSize: 17, fontWeight: '600' as const },
  cardTitle: { fontSize: 17, fontWeight: '600' as const },
  rowTitle: { fontSize: 15, fontWeight: '500' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 13, fontWeight: '400' as const },
} as const;

export function getGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export { formatLongDate, formatRelativeDay } from '@/ui/formatDateTime';
