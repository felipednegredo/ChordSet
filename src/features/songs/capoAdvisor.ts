import { type ChordInstrumentId, type ChordSheet, countChords, getFingerings, spellChord } from '../chords';
import { computePlaybackDisplay } from './playback';

/** Higher than this there is little neck left for the chords. */
const LAST_FRET = 7;
const MAX_OPTIONS = 3;

export interface CapoOption {
  capo: number;
  /** Key of the shapes the hand makes with the capo there. */
  shapesKey: string;
  /** How many times the song asks for a barre. */
  barres: number;
}

export interface CapoAdvice {
  current: CapoOption;
  /** The frets with fewest barres, the best first. May include the current one. */
  best: CapoOption[];
}

export interface CapoAdviceInput {
  /** Sheet as shown now, with the shapes for `capo`. */
  sheet: ChordSheet;
  shapesKey: string;
  soundingKey: string;
  capo: number;
  instrument: ChordInstrumentId;
}

/**
 * Compares where the capo can go. The song sounds the same everywhere; what
 * changes is how many barres the hand has to make, which anyone can check on
 * the diagrams.
 */
export function adviseCapo({
  sheet,
  shapesKey,
  soundingKey,
  capo,
  instrument,
}: CapoAdviceInput): CapoAdvice | null {
  const chords = [...countChords(sheet)];
  if (chords.length === 0) return null;

  const evaluate = (fret: number): CapoOption => {
    const shapes = computePlaybackDisplay({ originalKey: shapesKey, soundingKey, capo: fret });
    let barres = 0;
    for (const [chord, times] of chords) {
      const [shape] = getFingerings(spellChord(chord, shapes.semitones, shapes.spelling), instrument);
      // Without a known shape the chord is not easy either.
      if (!shape || shape.barre) barres += times;
    }
    return { capo: fret, shapesKey: shapes.shapesKey, barres };
  };

  const options = Array.from({ length: LAST_FRET + 1 }, (_, fret) => evaluate(fret));
  return {
    current: options[capo] ?? evaluate(capo),
    best: [...options].sort((a, b) => a.barres - b.barres || a.capo - b.capo).slice(0, MAX_OPTIONS),
  };
}
