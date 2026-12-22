import { Platform } from 'react-native';

/**
 * Each weight is its own family. Never combine these with `fontWeight`: Android
 * would thicken the glyphs artificially.
 */
export const fonts = {
  /** Narrow, so a long chord takes less room than the syllable under it. */
  condensed: 'BarlowCondensed-Bold',
  condensedSemi: 'BarlowCondensed-SemiBold',
  /** Made for low vision: I, l, 1, O and 0 are told apart. */
  text: 'AtkinsonHyperlegibleNext-Regular',
  textBold: 'AtkinsonHyperlegibleNext-Bold',
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
} as const;

export const fontAssets = {
  [fonts.condensed]: require('../../assets/fonts/BarlowCondensed_700Bold.ttf'),
  [fonts.condensedSemi]: require('../../assets/fonts/BarlowCondensed_600SemiBold.ttf'),
  [fonts.text]: require('../../assets/fonts/AtkinsonHyperlegibleNext_400Regular.ttf'),
  [fonts.textBold]: require('../../assets/fonts/AtkinsonHyperlegibleNext_700Bold.ttf'),
};
