import { fonts } from './fonts';

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** The song map and the section tags have square corners, like tape. */
export const radius = {
  control: 10,
  sheet: 18,
  round: 999,
} as const;

/** Minimum touch target — generous for use on a music stand. */
export const TOUCH_TARGET = 52;

export const typography = {
  display: { fontFamily: fonts.condensed, fontSize: 36, lineHeight: 42 },
  title: { fontFamily: fonts.condensed, fontSize: 26, lineHeight: 32 },
  heading: { fontFamily: fonts.condensed, fontSize: 21, lineHeight: 26 },
  /** Names of the parts of a song. */
  tag: { fontFamily: fonts.condensedSemi, fontSize: 17, lineHeight: 22 },
  /** Keys and chords outside the sheet. */
  chord: { fontFamily: fonts.condensed, fontSize: 26, lineHeight: 30 },
  body: { fontFamily: fonts.text, fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.textBold, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fonts.textBold, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: fonts.text, fontSize: 14, lineHeight: 19 },
} as const;

export type TypographyVariant = keyof typeof typography;
