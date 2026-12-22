import { useMemo } from 'react';

import type { Song } from '../../../types';
import { parseChordSheet, simplifySheet, splitLabelledSections, transposeSheet } from '../../chords';
import { computePlaybackDisplay } from '../playback';

interface DisplayOptions {
  soundingKey: string;
  capo: number;
  simplifyChords: boolean;
}

/** The sheet of a song as it is shown: transposed, for the capo in use, in named parts. */
export function useDisplayedSheet(song: Song | null, { soundingKey, capo, simplifyChords }: DisplayOptions) {
  const parsed = useMemo(() => {
    if (!song) return null;
    const sheet = parseChordSheet(song.content);
    return simplifyChords ? simplifySheet(sheet) : sheet;
  }, [song, simplifyChords]);
  const originalKey = song?.originalKey;
  return useMemo(() => {
    if (!parsed || originalKey === undefined) return null;
    const display = computePlaybackDisplay({ originalKey, soundingKey, capo });
    const transposed = transposeSheet(parsed, display.semitones, display.spelling);
    return { shapesKey: display.shapesKey, transposed, sheet: splitLabelledSections(transposed) };
  }, [parsed, originalKey, soundingKey, capo]);
}
