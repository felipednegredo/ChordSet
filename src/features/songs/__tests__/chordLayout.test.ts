import { chordText, parseChordSheet, toDisplayWords } from '../../chords';
import { CHORD_GAP, chordSpacing, chordWidth, lyricWidth } from '../chordLayout';

function layout(text: string, overhang = 1) {
  const line = parseChordSheet(text).sections[0].lines[0];
  if (line.kind !== 'lyrics') throw new Error('not a line of lyrics');
  const words = toDisplayWords(line.segments);
  const extra = chordSpacing(words, overhang);
  let x = 0;
  const chords: { start: number; end: number }[] = [];
  words.forEach((word, w) =>
    word.forEach(({ chord, text: lyric }, t) => {
      if (chord !== null) chords.push({ start: x, end: x + chordWidth(chordText(chord)) });
      x += lyricWidth(lyric) + extra[w][t];
    }),
  );
  return { chords, extra: extra.flat() };
}

describe('chordSpacing', () => {
  it('leaves the lyrics alone when the chords fit over them', () => {
    expect(layout('[G]Quando a noite che[D/F#]gar devagar').extra.every((e) => e === 0)).toBe(true);
  });

  it('lets a chord run over the next words', () => {
    expect(layout('[Em7]Eu vou lembrar').extra.every((e) => e === 0)).toBe(true);
  });

  it('never lets two chords touch', () => {
    const names = ['G', 'D/F#', 'C7M(9)', 'Am7(11)', 'F#m7(b5)', 'Bb'];
    const lyrics = ['', 'a', 'é ', 'eu vou ', 'iluminar ', 'mi'];
    for (let seed = 0; seed < 500; seed += 1) {
      let n = seed * 7919 + 13;
      const pick = <T>(list: T[]) => {
        n = (n * 1103515245 + 12345) % 2147483648;
        return list[Math.floor((n / 2147483648) * list.length)];
      };
      const text = `${Array.from({ length: 6 }, () => `[${pick(names)}]${pick(lyrics)}`).join('')}fim`;
      const { chords } = layout(text);
      for (let i = 1; i < chords.length; i += 1) {
        expect(chords[i].start - chords[i - 1].end).toBeGreaterThanOrEqual(CHORD_GAP - 1e-9);
      }
    }
  });
});
