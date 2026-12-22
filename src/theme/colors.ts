export interface ColorPalette {
  background: string;
  surface: string;
  /** Pressed rows, tracks and anything one step above `surface`. */
  raised: string;
  /** Dividers. Decorative only: too faint to mark a control. */
  line: string;
  /** Outline of controls, at least 3:1 on the background. */
  control: string;
  text: string;
  textMuted: string;
  /** Chords, keys, the running beat and the favorite star. Never actions. */
  chord: string;
  /** Main action, selection and chorus. */
  tape: string;
  /** Text and icons on `tape`, `bridge` and `chord`. */
  onTape: string;
  /** Verses in the song map. */
  tapeSoft: string;
  bridge: string;
  danger: string;
  success: string;
  flat: string;
  sharp: string;
}

/** Stage-friendly dark theme: only the music is amber. */
export const darkColors: ColorPalette = {
  background: '#0F1115',
  surface: '#171A21',
  raised: '#232833',
  line: '#2B303B',
  control: '#727A8A',
  text: '#F3F1EC',
  textMuted: '#A3A9B6',
  chord: '#F2B544',
  tape: '#F3F1EC',
  onTape: '#14161A',
  tapeSoft: '#3A4150',
  bridge: '#7DB8FF',
  danger: '#FF7B7B',
  success: '#3DD68C',
  flat: '#7DB8FF',
  sharp: '#FF8A6B',
};

/** Light theme for daylight rehearsals. */
export const lightColors: ColorPalette = {
  background: '#FBFCFD',
  surface: '#EEF1F4',
  raised: '#E0E5EA',
  line: '#D3D9E0',
  control: '#6D7684',
  text: '#14161A',
  textMuted: '#535B67',
  chord: '#8A4A00',
  tape: '#14161A',
  onTape: '#FBFCFD',
  tapeSoft: '#D3D9E0',
  bridge: '#1D5FB4',
  danger: '#B3261E',
  success: '#0C7A42',
  flat: '#1D5FB4',
  sharp: '#B83A1B',
};

/** Black screen and the strongest contrast, for reading at a distance in the dark. */
export const stageColors: ColorPalette = {
  ...darkColors,
  background: '#000000',
  text: '#FFFFFF',
  chord: '#FFC94D',
  tape: '#FFFFFF',
  onTape: '#000000',
};
