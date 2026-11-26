// Design tokens: the only place raw colors, sizes and durations are allowed. See docs/DESIGN.md.

export const color = {
  bg: '#F6F1E8',
  surface: '#FFFCF6',
  surfacePressed: '#EEE6D8',
  placeholder: '#E8DFD1',
  text: '#1E1A16',
  textMuted: '#5B534A',
  accent: '#A4441F',
  accentPressed: '#86361A',
  onAccent: '#FFFFFF',
  border: '#D9CFBF',
  borderStrong: '#857A6C',
  success: '#2B6A3F',
  danger: '#A3243B',
} as const;

export type ColorToken = keyof typeof color;

export const space = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export type SpaceToken = keyof typeof space;

export const radius = {
  sm: 4,
  md: 8,
  lg: 12,
} as const;

export const borderWidth = {
  hairline: 1,
} as const;

/** Font family names as registered with expo-font in app/_layout.tsx. */
export const fontFamily = {
  displayBold: 'Archivo_700Bold',
  displaySemiBold: 'Archivo_600SemiBold',
  body: 'IBMPlexSans_400Regular',
  bodySemiBold: 'IBMPlexSans_600SemiBold',
} as const;

interface TypeStyle {
  fontFamily: (typeof fontFamily)[keyof typeof fontFamily];
  fontSize: number;
  lineHeight: number;
  /** Cap on system font scaling, so headings stay on screen at the largest accessibility sizes. */
  maxFontSizeMultiplier: number;
}

export const type = {
  display: {
    fontFamily: fontFamily.displayBold,
    fontSize: 32,
    lineHeight: 38,
    maxFontSizeMultiplier: 1.6,
  },
  title: {
    fontFamily: fontFamily.displayBold,
    fontSize: 24,
    lineHeight: 30,
    maxFontSizeMultiplier: 1.8,
  },
  heading: {
    fontFamily: fontFamily.displaySemiBold,
    fontSize: 18,
    lineHeight: 24,
    maxFontSizeMultiplier: 2,
  },
  body: {
    fontFamily: fontFamily.body,
    fontSize: 16,
    lineHeight: 24,
    maxFontSizeMultiplier: 2.4,
  },
  label: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 15,
    lineHeight: 20,
    maxFontSizeMultiplier: 2.4,
  },
  caption: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    lineHeight: 18,
    maxFontSizeMultiplier: 2.4,
  },
} as const satisfies Record<string, TypeStyle>;

export type TypeToken = keyof typeof type;

export const iconSize = {
  sm: 16,
  md: 20,
  lg: 32,
} as const;

export type IconSizeToken = keyof typeof iconSize;

export const size = {
  /** Smallest touch target allowed for anything pressable (Apple HIG and AGENTS.md). */
  touchTarget: 44,
  /** Height of buttons and selectable rows at the default font scale. */
  control: 48,
  /** Width-to-height ratio of shop photos and their placeholder. */
  photoAspect: 4 / 3,
} as const;

/** System font scale at which rows stack their content vertically. */
export const largeFontScale = 1.5;

export const motion = {
  quick: 150,
  standard: 250,
  /** Reserved for the nearby alert, the app's one celebration. */
  celebrate: 1200,
} as const;

/**
 * Text and icon colors on the backgrounds they are designed for. The contrast test
 * requires 4.5:1 for `body`, and 3:1 for `large` text and `nonText` icons or outlines.
 */
export const contrastPairs: readonly {
  fg: ColorToken;
  bg: ColorToken;
  use: 'body' | 'large' | 'nonText';
}[] = [
  { fg: 'text', bg: 'bg', use: 'body' },
  { fg: 'text', bg: 'surface', use: 'body' },
  { fg: 'text', bg: 'surfacePressed', use: 'body' },
  { fg: 'textMuted', bg: 'bg', use: 'body' },
  { fg: 'textMuted', bg: 'surface', use: 'body' },
  { fg: 'textMuted', bg: 'placeholder', use: 'body' },
  { fg: 'accent', bg: 'bg', use: 'body' },
  { fg: 'accent', bg: 'surface', use: 'body' },
  { fg: 'accent', bg: 'surfacePressed', use: 'body' },
  { fg: 'onAccent', bg: 'accent', use: 'body' },
  { fg: 'onAccent', bg: 'accentPressed', use: 'body' },
  { fg: 'success', bg: 'surface', use: 'body' },
  { fg: 'success', bg: 'bg', use: 'body' },
  { fg: 'danger', bg: 'surface', use: 'body' },
  { fg: 'danger', bg: 'bg', use: 'body' },
  { fg: 'borderStrong', bg: 'bg', use: 'nonText' },
  { fg: 'borderStrong', bg: 'surface', use: 'nonText' },
  { fg: 'textMuted', bg: 'placeholder', use: 'nonText' },
];
