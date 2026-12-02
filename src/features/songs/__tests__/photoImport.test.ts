import { normalizeToChordPro, parseChordSheet, transposeSheet } from '../../chords';
import { assemblePhotoPages, photoToSheet, readPhotoPage, type PhotoWord } from '../photoImport';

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

it('reads each column top to bottom and extracts page headers and footers', () => {
  const page = readPhotoPage([
    word('Canção', 20, 0),
    word('CIFRAS', 450, 0),
    word('Grupo', 20, 22),
    word('Tom: Dm', 20, 44),
    word('Capo casa ②', 220, 44),
    word('C', 20, 100),
    word('Am', 330, 100),
    word('Primeira linha', 20, 120),
    word('Outra coluna', 330, 120),
    word('Fim esquerdo', 20, 145),
    word('Fim direito', 330, 145),
    word('Página 1 de 2', 450, 700),
  ]);
  expect(page.metadata).toEqual({ title: 'Canção', artist: 'Grupo', key: 'Dm', capo: 2 });
  expect(page.number).toBe(1);
  expect(page.columns).toEqual(['C\nPrimeira linha\nFim esquerdo', 'Am\nOutra coluna\nFim direito']);
  const pages = [page, { columns: ['Último verso'], metadata: {} }];
  expect(assemblePhotoPages(pages, false).content).toBe(page.columns.join('\n\n') + '\n\nÚltimo verso');
  const text = assemblePhotoPages(pages, true).content;
  const parsed = transposeSheet(parseChordSheet(normalizeToChordPro(text)), 2, 'sharp');
  expect(parsed.sections.map((s) => s.breakBefore)).toEqual([undefined, 'column_break', 'new_page']);
});

it('flags an unreadable capo and keeps a single column on a continuation page', () => {
  const page = readPhotoPage([word('Capo casa @', 0, 10), word('D', 0, 50), word('Verso', 0, 70)]);
  expect(page.checkCapo).toBe(true);
  expect(page.metadata.capo).toBeUndefined();
  expect(readPhotoPage([word('Outro verso', 0, 10)]).columns).toEqual(['Outro verso']);
});
