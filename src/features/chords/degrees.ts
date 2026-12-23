import { isAnnotation, parseChord } from './chord';
import { mod12, noteToSemitone } from './notes';
import { BASS_STEPS, FLAT_DEGREES, isDiminished, isMinorQuality, SHARP_DEGREES } from './spelling';
import { parseKey } from './transpose';

/** Semitones of the major scale, the reference for "b3" or "#4". */
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const ACCIDENTALS: Record<number, string> = { 0: '', 1: '#', 11: 'b' };
/** Correct on paper, but nobody calls the fourth "#3". */
const UNUSUAL = /^(?:#3|#7|b1|b4)$/;

function degreeName(interval: number, step: number): string | null {
  const accidental = ACCIDENTALS[mod12(interval - MAJOR_SCALE[step % 7])];
  const name = accidental === undefined ? null : `${accidental}${(step % 7) + 1}`;
  return name && !UNUSUAL.test(name) ? name : null;
}

const flatDegree = (interval: number) => degreeName(interval, FLAT_DEGREES[interval])!;

/** Scale steps from the tonic to the root, with sharps for the chords that lead up. */
function rootStep(interval: number, quality: string, minorKey: boolean): number {
  const goesUp = minorKey
    ? isDiminished(quality) && ![3, 8, 10].includes(interval)
    : isDiminished(quality) || (isMinorQuality(quality) && (interval === 1 || interval === 8));
  return (goesUp ? SHARP_DEGREES : FLAT_DEGREES)[interval];
}

/**
 * Writes a chord as a degree of the key, the way musicians call it out: in G,
 * "D/F#" is "5/7" and "Em7" is "6m7". The tonic is always 1, also in minor keys.
 * Extensions that start with a number go in parentheses, so "D7" is "5(7)" and
 * not "57". What is not a chord comes back untouched.
 */
export function chordDegree(symbol: string, key: string): string {
  const parsed = parseKey(key);
  const chord = isAnnotation(symbol) ? null : parseChord(symbol);
  if (!parsed || !chord) return symbol;
  const tonic = noteToSemitone(parsed.root)!;
  const root = mod12(noteToSemitone(chord.root)! - tonic);
  const step = rootStep(root, chord.quality, parsed.minor);
  const quality = chord.quality.replace(/^\d[^(]*/, (extension) => `(${extension})`);
  let bass = '';
  if (chord.bass) {
    // The bass belongs to its chord: the third of 3 is #5, not b6.
    const interval = mod12(noteToSemitone(chord.bass)! - tonic);
    bass = `/${degreeName(interval, step + BASS_STEPS[mod12(interval - root)]) ?? flatDegree(interval)}`;
  }
  return `${degreeName(root, step) ?? flatDegree(root)}${quality}${bass}`;
}
