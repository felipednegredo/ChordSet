import { chordDegree } from '../degrees';
import { MAJOR_KEYS, MINOR_KEYS, spellChord } from '../spelling';

const inKey = (key: string, chords: string) =>
  chords
    .split(' ')
    .map((chord) => chordDegree(chord, key))
    .join(' ');

describe('chordDegree', () => {
  it.each([
    ['G', 'G D/F# Em7 C D7 F', '1 5/7 6m7 4 5(7) b7'],
    ['C', 'C Dm Em F G Am B°', '1 2m 3m 4 5 6m 7°'],
    ['Bb', 'Bb Cm7 F/A Eb9 Gb Ab', '1 2m7 5/7 4(9) b6 b7'],
    // The author may write the same pitch the other way.
    ['Bb', 'A# D# G#', '1 4 b7'],
    ['F#', 'F# G#m A#m B C# E#°', '1 2m 3m 4 5 7°'],
  ])('major key of %s', (key, chords, degrees) => {
    expect(inKey(key, chords)).toBe(degrees);
  });

  it.each([
    ['Am', 'Am Dm E7 F G C B° G#°', '1m 4m 5(7) b6 b7 b3 2° 7°'],
    ['Em', 'Em B7/D# D Am/C', '1m 5(7)/7 b7 4m/b6'],
  ])('minor key of %s', (key, chords, degrees) => {
    expect(inKey(key, chords)).toBe(degrees);
  });

  it('writes passing chords with sharps, as the sheet does', () => {
    expect(inKey('C', 'C#° D#° F#° G#° Db Eb Ab')).toBe('#1° #2° #4° #5° b2 b3 b6');
  });

  it('writes the bass as part of its chord', () => {
    expect(inKey('G', 'G/B B/D# C/Bb Am/G Eb/G')).toBe('1/3 3/#5 4/b3 2m/1 b6/1');
  });

  it('separates the extension from the degree', () => {
    expect(inKey('C', 'G7(9) C7M G7/9 Dm7(b5) F6 Gsus4 A5 C+')).toBe(
      '5(7)(9) 1(7M) 5(7/9) 2m7(b5) 4(6) 5sus4 6(5) 1+',
    );
  });

  it.each([
    ['major', MAJOR_KEYS, 'C G/B Am7 F C#° Dm7 G7 Bb Ab Fm F/A E7/G#'],
    ['minor', MINOR_KEYS, 'Cm Fm7 G7 Ab Eb/G Bb Db D° B° G7/B'],
  ])('is the same in every %s key', (_, keys, chords) => {
    const [first] = keys;
    const expected = inKey(first, chords);
    keys.forEach((key, semitones) => {
      const moved = chords.split(' ').map((chord) => spellChord(chord, semitones, { key }));
      expect([key, inKey(key, moved.join(' '))]).toEqual([key, expected]);
    });
  });

  it('leaves alone what is not a chord', () => {
    expect(inKey('G', '*(2x) N.C. |')).toBe('*(2x) N.C. |');
    expect(chordDegree('G', '?')).toBe('G');
  });
});
