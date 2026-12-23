import { parseChordSheet } from '../parser';
import { collectChords, transposeSheet } from '../sheet';
import {
  canonicalKey,
  chordNotes,
  displayKey,
  MAJOR_KEYS,
  MINOR_KEYS,
  moveKey,
  spellChord,
} from '../spelling';
import { computePlaybackDisplay } from '../../songs/playback';
import { chordPitches } from '../harmony';
import { mod12, noteToSemitone } from '../notes';

const inKey = (chords: string, from: string, to: string, capo = 0) => {
  const display = computePlaybackDisplay({ originalKey: from, soundingKey: to, capo });
  return collectChords(transposeSheet(parseChordSheet(chords), display.semitones, display.spelling)).join(
    ' ',
  );
};

describe('chord spelling', () => {
  it('writes the borrowed chord of C as Bb', () => {
    expect(inKey('G D F C', 'G', 'C')).toBe('C G Bb F');
  });

  it.each([
    // Diatonic chords of every major key, from G.
    ['C', 'C Dm Em F G Am B°'],
    ['Db', 'Db Ebm Fm Gb Ab Bbm C°'],
    ['D', 'D Em F#m G A Bm C#°'],
    ['Eb', 'Eb Fm Gm Ab Bb Cm D°'],
    ['E', 'E F#m G#m A B C#m D#°'],
    ['F', 'F Gm Am Bb C Dm E°'],
    ['F#', 'F# G#m A#m B C# D#m E#°'],
    ['Ab', 'Ab Bbm Cm Db Eb Fm G°'],
    ['A', 'A Bm C#m D E F#m G#°'],
    ['Bb', 'Bb Cm Dm Eb F Gm A°'],
    ['B', 'B C#m D#m E F# G#m A#°'],
  ])('writes the chords of %s', (key, expected) => {
    expect(inKey('G Am Bm C D Em F#°', 'G', key)).toBe(expected);
  });

  it.each([
    ['Cm', 'Cm D° Eb Fm Gm Ab Bb G'],
    ['C#m', 'C#m D#° E F#m G#m A B G#'],
    ['Dm', 'Dm E° F Gm Am Bb C A'],
    ['Ebm', 'Ebm F° Gb Abm Bbm Cb Db Bb'],
    ['Em', 'Em F#° G Am Bm C D B'],
    ['Fm', 'Fm G° Ab Bbm Cm Db Eb C'],
    ['F#m', 'F#m G#° A Bm C#m D E C#'],
    ['Gm', 'Gm A° Bb Cm Dm Eb F D'],
    ['G#m', 'G#m A#° B C#m D#m E F# D#'],
    ['Bbm', 'Bbm C° Db Ebm Fm Gb Ab F'],
    ['Bm', 'Bm C#° D Em F#m G A F#'],
  ])('writes the chords of %s', (key, expected) => {
    expect(inKey('Am B° C Dm Em F G E', 'Am', key)).toBe(expected);
  });

  it('writes notes outside the key by their role', () => {
    expect(spellChord('C', 3, { key: 'C' })).toBe('Eb');
    expect(spellChord('C', 8, { key: 'C' })).toBe('Ab');
    expect(spellChord('F#m7(b5)', 0, { key: 'C' })).toBe('F#m7(b5)');
    expect(spellChord('Ab°', 0, { key: 'C' })).toBe('G#°');
    expect(spellChord('A/Db', 0, { key: 'F' })).toBe('A/C#');
    expect(spellChord('D/F#', 5, { key: 'Bb' })).toBe('G/B');
    expect(spellChord('*(2x)', 5, { key: 'Bb' })).toBe('*(2x)');
  });

  it('never changes the pitch of a chord', () => {
    for (const key of [...MAJOR_KEYS, ...MINOR_KEYS]) {
      for (const root of ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
        for (const quality of ['', 'm', '°', 'm7(b5)', '7/D#', 'm/Bb', '/E']) {
          const chord = root + quality;
          for (let n = 0; n < 12; n += 1) {
            const moved = chordPitches(spellChord(chord, n, { key }));
            const expected = chordPitches(chord)!.pitchClasses.map((p) => mod12(p + n));
            expect([...moved!.pitchClasses].sort()).toEqual(expected.sort());
          }
        }
      }
    }
  });
});

describe('keys shown to the person', () => {
  it('offers 24 keys, one per pitch', () => {
    MAJOR_KEYS.forEach((key, index) => expect(noteToSemitone(key)).toBe(index));
    MINOR_KEYS.forEach((key, index) => expect(noteToSemitone(key.slice(0, -1))).toBe(index));
  });

  it('never shows D#, G# or A# major', () => {
    for (const saved of ['D#', 'G#', 'A#']) {
      expect(canonicalKey(saved)).not.toContain('#');
      expect(displayKey(saved, saved)).not.toContain('#');
      for (let n = -12; n <= 12; n += 1) expect(moveKey(saved, n)).not.toMatch(/^[DGA]#$/);
    }
  });

  it('keeps the spelling the author chose for the original key', () => {
    expect(displayKey('Gb', 'Gb')).toBe('Gb');
    expect(displayKey('Gb', 'C')).toBe('F#');
    expect(inKey('Gb Cb', 'Gb', 'Gb')).toBe('Gb Cb');
    expect(inKey('D# G# A#', 'D#', 'D#')).toBe('Eb Ab Bb');
  });

  it('uses the shapes with a capo', () => {
    expect(inKey('G F C', 'G', 'Bb', 3)).toBe('G F C');
    expect(inKey('G F C', 'G', 'F', 0)).toBe('F Eb Bb');
  });
});

describe('chordNotes', () => {
  it.each([
    ['C', 'C E G'],
    ['Db', 'Db F Ab'],
    ['C#m7', 'C# E G# B'],
    ['F#7M', 'F# A# C# E#'],
    ['Bm7(b5)', 'B D F A'],
    ['C°', 'C Eb Gb A'],
    ['C+', 'C E G#'],
    ['D/F#', 'F# D A'],
    ['C/Bb', 'Bb C E G'],
    ['G7(9)', 'G B D F A'],
    ['N.C.', ''],
  ])('%s → %s', (symbol, notes) => {
    expect(chordNotes(symbol).join(' ')).toBe(notes);
  });
});
