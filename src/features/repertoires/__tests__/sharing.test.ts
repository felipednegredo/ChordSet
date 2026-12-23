import { parseSharedRepertoire } from '../sharing';

const song = {
  title: 'Exemplo',
  artist: 'Artista',
  originalKey: 'C',
  currentKey: 'D',
  capo: 2,
  content: '[C]letra',
  rhythm: '',
  tempo: 80,
};

function message(entries: unknown[], date: string | null = '2026-12-03') {
  return 'CHORDSET:1\n' + JSON.stringify({ name: 'Ensaio', date, entries });
}

test('imports song content and overrides in order', () => {
  const payload = parseSharedRepertoire(
    message([
      { song, key: 'G', capo: 3, note: 'Só voz' },
      { song, key: null, capo: null },
    ]),
  );
  expect(payload.entries[0]).toMatchObject({ song, key: 'G', capo: 3, note: 'Só voz' });
  // Older versions of the app send no note.
  expect(payload.entries[1]).toMatchObject({ key: null, capo: null, note: '' });
});

test('rejects invalid version, date and malformed entries before writing', () => {
  expect(() => parseSharedRepertoire('CHORDSET:2\n{}')).toThrow();
  expect(() => parseSharedRepertoire(message([], '2026-02-30'))).toThrow();
  expect(() => parseSharedRepertoire(message([{ song, key: 'G', capo: -1 }]))).toThrow();
  expect(() =>
    parseSharedRepertoire(message([{ song: { ...song, content: '' }, key: null, capo: null }])),
  ).toThrow();
});
