import { normalizeToChordPro, parseChordSheet, transposeSheet } from '../../chords';
import tiltedPhoto from './tiltedPhoto.json';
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

/** Words a real text reader found in a photo turned 2.5 degrees, with its mistakes. */
const tilted = (tiltedPhoto as [string, number, number, number, number][]).map(
  ([text, left, top, right, bottom]) => ({ text, left, top, right, bottom }),
);

it('reads a crooked photo: lines, stanzas and badly read sharps', () => {
  const page = readPhotoPage(tilted);
  expect(page.metadata).toEqual({
    title: 'Caminho de Volta',
    artist: 'Banda Demonstração',
    key: 'G',
    capo: 2,
  });
  expect(page.columns).toHaveLength(1);
  expect(page.columns[0]).toContain(
    '[Primeira Parte]\nG              D/F#\nQuando a noite chegar devagar\nEm7                C7M(9)\nEu vou lembrar do caminho de volta',
  );
  expect(page.columns[0]).toContain('outra porta\n\n[Refrão]\nC            G/B\nE eu canto alto outra vez');
  expect(page.columns[0]).toContain('C#m7           F#m\nSe a estrada for longa demais');
  expect(page.repaired).toEqual(expect.arrayContaining(['D/F#', 'C#m7', 'F#m']));
});

it('does not turn words into chords', () => {
  expect(photoToSheet([word('Fim', 8, 10)])).toBe('Fim');
  expect(photoToSheet([word('A', 8, 10), word('Dita', 30, 10)])).toBe('A Dita');
});

it('separates columns when a stain crosses the space between them', () => {
  const rows = Array.from({ length: 12 }, (_, i) => [
    word(`Esquerda ${i}`, 0, 100 + i * 24),
    word(`Direita ${i}`, 300, 100 + i * 24),
  ]).flat();
  const page = readPhotoPage([...rows, { text: '—', left: 60, right: 340, top: 400, bottom: 412 }]);
  expect(page.columns).toHaveLength(2);
  expect(page.columns[1].startsWith('Direita 0\nDireita 1')).toBe(true);
});

it('reads the key without a space after the colon and a bar read as a letter', () => {
  const page = readPhotoPage([
    word('Tom:À', 0, 0),
    word('AICH', 0, 40),
    word('Bm7', 60, 40),
    word('Havia luz', 0, 56),
  ]);
  expect(page.metadata.key).toBe('A');
  expect(page.columns[0]).toBe('A/C#    Bm7\nHavia luz');
});

it('takes a large first line as the title and guesses the key', () => {
  const page = readPhotoPage([
    { text: 'Canção', left: 0, right: 90, top: 0, bottom: 26 },
    word('Am', 0, 50),
    word('Primeiro verso', 0, 66),
    word('F', 0, 82),
    word('Segundo verso', 0, 98),
    word('Am', 0, 114),
    word('Terceiro verso', 0, 130),
  ]);
  expect(page.metadata.title).toBe('Canção');
  expect(assemblePhotoPages([page], false).metadata).toMatchObject({ title: 'Canção', key: 'Am' });
});
