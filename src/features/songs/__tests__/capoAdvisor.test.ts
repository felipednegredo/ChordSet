import { parseChordSheet, transposeSheet } from '../../chords';
import { adviseCapo } from '../capoAdvisor';
import { computePlaybackDisplay } from '../playback';

function advise(chords: string, key: string, capo = 0, soundingKey = key) {
  const display = computePlaybackDisplay({ originalKey: key, soundingKey, capo });
  const sheet = transposeSheet(parseChordSheet(chords), display.semitones, display.spelling);
  return adviseCapo({ sheet, shapesKey: display.shapesKey, soundingKey, capo, instrument: 'guitar' });
}

describe('adviseCapo', () => {
  it('finds the fret where the hand rests', () => {
    // Ab with a capo on the 1st fret is played as G.
    const advice = advise('Ab Eb Fm Db\nAb Eb Db', 'Ab')!;
    expect(advice.current).toEqual({ capo: 0, shapesKey: 'Ab', barres: 7 });
    expect(advice.best[0]).toEqual({ capo: 1, shapesKey: 'G', barres: 0 });
  });

  it('weighs a chord by how often it is played', () => {
    expect(advise('C F G F', 'C')!.current.barres).toBe(2);
  });

  it('prefers the lowest fret and keeps no more than three', () => {
    const { best } = advise('G D Em C', 'G')!;
    expect(best).toHaveLength(3);
    expect(best[0]).toEqual({ capo: 0, shapesKey: 'G', barres: 0 });
    expect(best.map(({ capo }) => capo)).toEqual([...best.map(({ capo }) => capo)].sort((a, b) => a - b));
  });

  it('gives the same answer wherever the capo is now', () => {
    const chords = 'Bb F Gm Eb';
    const expected = advise(chords, 'Bb')!.best;
    for (const capo of [1, 3, 9]) expect(advise(chords, 'Bb', capo)!.best).toEqual(expected);
    expect(advise(chords, 'Bb', 9)!.current).toMatchObject({ capo: 9, shapesKey: 'Db' });
  });

  it('follows the key chosen by the person', () => {
    expect(advise('G D Em C', 'G', 0, 'A')!.best.find(({ capo }) => capo === 2)).toEqual({
      capo: 2,
      shapesKey: 'G',
      barres: 0,
    });
  });

  it('has nothing to say about a song without chords', () => {
    expect(advise('Só letra aqui', 'C')).toBeNull();
  });
});
