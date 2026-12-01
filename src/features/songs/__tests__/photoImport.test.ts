import { photoToSheet, type PhotoWord } from '../photoImport';

function word(text: string, left: number, top: number): PhotoWord {
  return { text, left, right: left + text.length * 8, top, bottom: top + 12 };
}

it('reorders OCR blocks and aligns chord changes with the photographed lyric', () => {
  expect(
    photoToSheet([
      word('Senhor', 72, 30),
      word('D/F#', 72, 9),
      word('Grande', 8, 31),
      word('G', 8, 10),
      word('é', 60, 30),
    ]),
  ).toBe('G        D/F#\nGrande é Senhor');
});

it('keeps standalone chord rows and handles empty photos', () => {
  expect(photoToSheet([word('Am', 4, 10), word('G7', 28, 10)])).toBe('Am G7');
  expect(photoToSheet([])).toBe('');
});
