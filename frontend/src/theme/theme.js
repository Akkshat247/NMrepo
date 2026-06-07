/**
 * Central design tokens for notebrain.
 *
 * Aesthetic: light, warm and playful — cream paper, a vibrant lime-green
 * brand, and bright "sticky note" cards. A matching warm-dark palette powers
 * the light/dark toggle. Colors are consumed via `useTheme()` so the whole UI
 * can flip at runtime; spacing / radius / typography are mode-independent.
 */

import { Platform } from 'react-native';

// ─── Cross-platform style helpers ─────────────────────────────
// These style props only mean something on react-native-web. On iOS/Android we
// emit nothing so we don't ship invalid style keys (keeps the code one source
// of truth for both platforms instead of forking layouts).
const isWeb = Platform.OS === 'web';
/** Smooth CSS hover/focus transition on web; no-op on native. */
export const transition = (ms = 150) => (isWeb ? { transitionDuration: `${ms}ms` } : {});
/** Hide the focus outline on web text inputs; no-op on native. */
export const noOutline = isWeb ? { outlineStyle: 'none' } : {};
/** Pointer cursor on web; no-op on native. */
export const pointer = isWeb ? { cursor: 'pointer' } : {};

export const lightColors = {
  bg: '#F4F1E6',          // warm cream paper
  panelGreen: '#86DB57',  // hero panel + brand green
  surface: '#FFFFFF',
  surfaceAlt: '#FBF9F0',
  inputBg: '#F6F4EA',
  border: '#E7E3D2',
  borderStrong: '#D9D4BF',

  text: '#23231D',
  textMuted: '#6F6E61',
  textFaint: '#A6A493',

  primary: '#7ED957',
  primaryDark: '#5FB83C',
  primaryText: '#1F2B12',

  accent: '#FF6B5E',
  danger: '#E5564B',
  warning: '#F4C84A',

  // Editor page background + writing sheet — kept distinct so the sheet pops.
  editorBg: '#E3DDC8',
  editorSheet: '#FFFFFF',

  overlay: 'rgba(30,28,18,0.45)',
  white: '#FFFFFF',
  black: '#000000',
};

export const darkColors = {
  bg: '#16140E',          // warm near-black
  panelGreen: '#5FB83C',  // deeper brand green for the hero
  surface: '#201E16',
  surfaceAlt: '#28251A',
  inputBg: '#221F17',
  border: '#34301F',
  borderStrong: '#46412C',

  text: '#F3F0E2',
  textMuted: '#ACA893',
  textFaint: '#726E5A',

  primary: '#7ED957',
  primaryDark: '#5FB83C',
  primaryText: '#16210B',

  accent: '#FF7A6E',
  danger: '#F0685D',
  warning: '#F4C84A',

  // Editor page background (near-black) + a clearly lighter writing sheet so
  // the editing area stands out strongly in dark mode.
  editorBg: '#0C0B06',
  editorSheet: '#2C2819',

  overlay: 'rgba(0,0,0,0.6)',
  white: '#FFFFFF',
  black: '#000000',
};

// Default export kept as the light palette for any non-hook consumers.
export const colors = lightColors;

/**
 * Sticky-note palette — bright fills with a darker `tint` for the tag pill and
 * border. Shared across both modes (sticky notes stay vivid on dark too).
 */
export const noteColors = [
  { bg: '#FCE38A', tint: '#EBCB55' }, // yellow
  { bg: '#C3E88D', tint: '#A4D564' }, // green
  { bg: '#AFC9F2', tint: '#8BAEEA' }, // blue
  { bg: '#F4A9A0', tint: '#EC857B' }, // coral
  { bg: '#CDB9F1', tint: '#B095E8' }, // lavender
  { bg: '#F7B7DA', tint: '#F08FC5' }, // pink
];

export const rotations = ['-2deg', '1.5deg', '-1deg', '2deg', '-1.5deg', '1deg'];

// VIBGYOR spectrum a tag can take (soft pastels so dark text stays readable).
export const tagPalette = [
  '#C9A8E9', // violet
  '#A6ACEC', // indigo
  '#9CC4F0', // blue
  '#B5E59A', // green
  '#F6E08A', // yellow
  '#F7C285', // orange
  '#F4A3A0', // red
];

function darken(hex, factor = 0.2) {
  let h = (hex || '').replace('#', '');
  if (h.length === 8) h = h.slice(0, 6);
  if (h.length !== 6) return hex;
  const n = parseInt(h, 16);
  const ch = (v) => Math.max(0, Math.round(v * (1 - factor))).toString(16).padStart(2, '0');
  return '#' + ch((n >> 16) & 255) + ch((n >> 8) & 255) + ch(n & 255);
}

/**
 * Given a tag's fill color, return a matching darker tint for its border/pill.
 * Uses the preset note tint when available, otherwise darkens the color.
 */
export function tintForColor(bg) {
  const hit = noteColors.find((n) => n.bg.toLowerCase() === (bg || '').toLowerCase());
  return hit ? hit.tint : darken(bg, 0.22);
}

export const gradients = {
  brand: [lightColors.primary, lightColors.primary],
  candy: [lightColors.primary, lightColors.primaryDark],
  noteAccents: noteColors.map((n) => [n.bg, n.tint]),
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 36 };

export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 };

export const typography = {
  hero: { fontSize: 38, fontWeight: '800', letterSpacing: -1 },
  display: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  heading: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 15, fontWeight: '500' },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  caption: { fontSize: 12, fontWeight: '600' },
};

export const shadow = {
  card: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 18, elevation: 4 },
  note: { shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.14, shadowRadius: 10, elevation: 4 },
  hover: { shadowColor: '#000', shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.22, shadowRadius: 24, elevation: 10 },
  noteHover: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.16, shadowRadius: 15, elevation: 7 },
  raise: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 5 },
  soft: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 2 },
};

export default { lightColors, darkColors, colors, noteColors, rotations, gradients, spacing, radius, typography, shadow };
