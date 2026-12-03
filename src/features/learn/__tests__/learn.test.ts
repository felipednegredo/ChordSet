import { parseChordSheet } from '../../chords';
import { chordTargets, grade, melodyTargets, passages, readRhythm, stringTargets } from '../exercise';
import { analyze, AttackListener } from '../listener';

const rate = 12000;
function tone(midis: number[], length = 1200) {
  return Float32Array.from({ length }, (_, i) =>
    midis.reduce((v, m) => v + 0.18 * Math.sin((2 * Math.PI * 440 * 2 ** ((m - 69) / 12) * i) / rate), 0),
  );
}

test('retains repeated chords and explicit timing metadata', () => {
  const sheet = parseChordSheet('{practice_beats_1: 2/1 1 1}\n[C]a [C]b [G]c');
  expect(passages(sheet)[0].chords).toEqual(['C', 'C', 'G']);
  expect(readRhythm(sheet.metadata.extra.practice_beats_1, 3)?.[0]).toEqual({ gap: 2, hold: 1 });
  expect(readRhythm('1/2', 1)).toBeNull();
  expect(readRhythm('1 4', 3)).toBeNull();
});
test('recognizes a transposed triad and rejects its parallel minor and a single note', () => {
  const [target] = chordTargets(['C'], 2);
  expect(analyze(tone([50, 57, 62, 66]), rate, 440, target).correct).toBe(true);
  expect(analyze(tone([50, 57, 62, 65]), rate, 440, target).correct).toBe(false);
  expect(analyze(tone([62]), rate, 440, target).correct).toBe(false);
});
test('checks the exact octave and abstains for silence and clipping', () => {
  const [target] = melodyTargets('D4');
  expect(analyze(tone([62]), rate, 440, target).correct).toBe(true);
  expect(analyze(tone([74]), rate, 440, target).correct).toBe(false);
  for (const level of [0, 1])
    expect(analyze(new Float32Array(1200).fill(level), rate, 440, target).correct).toBeNull();
  const open = stringTargets('C', 'guitar', 0),
    capo = stringTargets('C', 'guitar', 2);
  expect(capo.map((t) => t.midi)).toEqual(open.map((t) => t.midi! + 2));
});
test('separates attack interval from sustain and leaves free practice ungraded for time', () => {
  const targets = melodyTargets('C4 D4');
  const takes = [
    { at: 0, end: 750, correct: true, clarity: 95 },
    { at: 1700, end: 2200, correct: true, clarity: 97 },
  ];
  const result = grade(targets, takes, readRhythm('2/1 2', 2), 80);
  expect(result[0].holdError).toBe(0);
  expect(result[1].delta).toBe(200);
  expect(grade(targets, takes, null, 80)[1]).toMatchObject({ gap: 1700, delta: null, offset: null });
});
test('a held note across small PCM buffers yields one attack and release', () => {
  const attacks: number[] = [],
    ends: number[] = [];
  const tracker = new AttackListener(
    (at) => attacks.push(at),
    (at) => ends.push(at),
  );
  const samples = tone([60], 3600);
  for (let i = 0; i < samples.length; i += 240) tracker.push(samples.subarray(i, i + 240), rate);
  tracker.push(new Float32Array(1200), rate);
  expect(attacks).toHaveLength(1);
  expect(ends).toHaveLength(1);
  expect(ends[0] - attacks[0]).toBeCloseTo(300, -1);
});

test('preserves imported verse and chorus labels when choosing a passage', () => {
  const sheet = parseChordSheet('[Verso]\n[C]um\n[Refrão]\n[G]dois');
  expect(passages(sheet)).toEqual([
    { label: 'Verso', chords: ['C'], lyrics: ['um'] },
    { label: 'Refrão', chords: ['G'], lyrics: ['dois'] },
  ]);
});

test('keeps lyric context aligned with repeated chord attacks', () => {
  const section = passages(parseChordSheet('[C]primeiro [C]segundo [G]terceiro'))[0];
  const targets = chordTargets(section.chords, 0, section.lyrics);
  expect(targets.map((target) => target.lyrics)).toEqual(['primeiro', 'segundo', 'terceiro']);
});
