import { formatChord, parseChord } from './chord';
import { chordTones } from './harmony';
import { type Accidental, mod12, noteToSemitone, semitoneToNote } from './notes';
import { parseKey, preferredAccidental, transposeChord } from './transpose';

/**
 * Note spelling that follows a key signature: the same pitch is "Bb" in F and
 * "A#" in B. Only decides how notes are written; pitches never change.
 */

/** The keys offered everywhere in the app, one per pitch, spelled with the fewest accidentals. */
export const MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
export const MINOR_KEYS = [
  'Cm',
  'C#m',
  'Dm',
  'Ebm',
  'Em',
  'Fm',
  'F#m',
  'Gm',
  'G#m',
  'Am',
  'Bbm',
  'Bm',
] as const;

/** Keys whose signature exists (up to 7 accidentals). "D#" major, for instance, does not. */
const REAL_KEYS = new Set<string>([...MAJOR_KEYS, ...MINOR_KEYS, 'C#', 'Gb', 'Cb', 'D#m', 'A#m', 'Abm']);

export function isRealKey(key: string): boolean {
  return REAL_KEYS.has(key.trim());
}

/** The app's spelling of a key: "D#" → "Eb", "Abm" → "G#m". Unknown text is returned untouched. */
export function canonicalKey(key: string): string {
  const parsed = parseKey(key);
  const semitone = parsed && noteToSemitone(parsed.root);
  if (!parsed || semitone === null) return key;
  return (parsed.minor ? MINOR_KEYS : MAJOR_KEYS)[semitone];
}

/** Moves a key by semitones, always landing on the app's spelling. */
export function moveKey(key: string, semitones: number): string {
  const parsed = parseKey(key);
  const semitone = parsed && noteToSemitone(parsed.root);
  if (!parsed || semitone === null) return key;
  return (parsed.minor ? MINOR_KEYS : MAJOR_KEYS)[mod12(semitone + semitones)];
}

/**
 * How a saved key is shown. The key the song was written in keeps the author's
 * spelling (its chords are shown as typed); any other uses the app's list.
 */
export function displayKey(key: string, originalKey?: string): string {
  return key === originalKey && isRealKey(key) ? key : canonicalKey(key);
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;

/** Letter steps above the tonic for each semitone: 1 b2 2 b3 3 4 #4 5 b6 6 b7 7. */
export const FLAT_DEGREES = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
/** Passing chords go up, so they are written with sharps: #1 #2 #4 #5 #6. */
export const SHARP_DEGREES = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
/** Letter steps from a chord root to its bass note, by semitone. */
export const BASS_STEPS = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
const DIATONIC = new Set([0, 2, 4, 5, 7, 9, 11]);

/** Writes a pitch with a given letter, or null when that takes more than one accidental. */
function withLetter(semitone: number, letterIndex: number): string | null {
  const letter = LETTERS[letterIndex % 7];
  const offset = mod12(semitone - noteToSemitone(letter)!);
  if (offset === 0) return letter;
  if (offset === 1) return `${letter}#`;
  if (offset === 11) return `${letter}b`;
  return null;
}

const isAwkward = (note: string) => /^(?:E#|B#|Fb|Cb)$/.test(note);

export const isDiminished = (quality: string) => /^(?:dim|[°ºø]|m7?\(?(?:b5|5-)|m7\/b5)/.test(quality);
export const isMinorQuality = (quality: string) => /^m(?!aj)/.test(quality);

/** Writes the root of a chord in a key. Minor keys share the signature of their relative major. */
export function spellRoot(semitone: number, key: string, quality = ''): string {
  const parsed = parseKey(key);
  if (!parsed) return semitoneToNote(semitone);
  const plain = semitoneToNote(semitone, preferredAccidental(key));
  const tonic = mod12(noteToSemitone(parsed.root)! + (parsed.minor ? 3 : 0));
  const tonicLetter = LETTERS.indexOf(parsed.root[0] as (typeof LETTERS)[number]) + (parsed.minor ? 2 : 0);
  const degree = mod12(semitone - tonic);
  const goesUp = isDiminished(quality) || (isMinorQuality(quality) && (degree === 1 || degree === 8));
  const steps = (goesUp ? SHARP_DEGREES : FLAT_DEGREES)[degree];
  const note = withLetter(semitone, tonicLetter + steps);
  // "E#", "Cb" and the like only where the key signature really asks for them.
  return note && (DIATONIC.has(degree) || !isAwkward(note)) ? note : plain;
}

/** Writes an inverted bass as part of its chord: the third of A is C#, never Db. */
export function spellBass(semitone: number, root: string, key: string): string {
  const interval = mod12(semitone - noteToSemitone(root)!);
  const letter = LETTERS.indexOf(root[0] as (typeof LETTERS)[number]);
  const inKey = spellRoot(semitone, key);
  const note = withLetter(semitone, letter + BASS_STEPS[interval]);
  return note && (note === inKey || !isAwkward(note)) ? note : inKey;
}

/** Notes of a chord, the lowest first: "D/F#" → F# D A. Empty when it is not a chord. */
export function chordNotes(symbol: string): string[] {
  const chord = parseChord(symbol);
  if (!chord) return [];
  const { intervals } = chordTones(chord.quality);
  const root = noteToSemitone(chord.root)!;
  const letter = LETTERS.indexOf(chord.root[0] as (typeof LETTERS)[number]);
  const key = `${chord.root}${isMinorQuality(chord.quality) ? 'm' : ''}`;
  // An altered fifth is still a fifth: C° has Gb and C+ has G#.
  const isFifth = (interval: number) =>
    !intervals.includes(7) && ((interval === 6 && intervals.includes(3)) || interval === 8);
  const notes = intervals.map((interval) => {
    const note = isFifth(interval) ? withLetter(mod12(root + interval), letter + 4) : null;
    return note && !isAwkward(note) ? note : spellBass(mod12(root + interval), chord.root, key);
  });
  if (!chord.bass) return notes;
  const bass = noteToSemitone(chord.bass);
  return [chord.bass, ...notes.filter((note) => noteToSemitone(note) !== bass)];
}

/** Either plain sharps/flats or the signature of a key. */
export type Spelling = Accidental | { key: string };

/** Transposes a chord symbol and writes it the way the given key does. */
export function spellChord(symbol: string, semitones: number, spelling: Spelling): string {
  if (typeof spelling === 'string') return transposeChord(symbol, semitones, spelling);
  const chord = parseChord(symbol);
  if (!chord) return symbol;
  const root = spellRoot(noteToSemitone(chord.root)! + semitones, spelling.key, chord.quality);
  return formatChord({
    root,
    quality: chord.quality,
    bass: chord.bass && spellBass(noteToSemitone(chord.bass)! + semitones, root, spelling.key),
  });
}
