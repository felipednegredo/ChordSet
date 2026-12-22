import type { ColorPalette } from '../../../theme';
import type { SectionKind } from '../../chords';

/** Each kind of part has its own tape. The name is always written too: colour is never the only cue. */
export function tapeColors(kind: SectionKind, colors: ColorPalette) {
  switch (kind) {
    case 'chorus':
      return { background: colors.tape, border: colors.tape, text: colors.onTape };
    case 'bridge':
      return { background: colors.bridge, border: colors.bridge, text: colors.onTape };
    case 'intro':
    case 'solo':
    case 'tab':
      return { background: 'transparent', border: colors.control, text: colors.text };
    default:
      return { background: colors.tapeSoft, border: colors.tapeSoft, text: colors.text };
  }
}
