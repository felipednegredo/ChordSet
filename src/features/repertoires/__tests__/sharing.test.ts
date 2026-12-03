import { decodeRepertoire, encodeRepertoire, type SharedRepertoire } from '../sharing';

const repertoire: SharedRepertoire = {
  name: 'Ensaio',
  date: '2026-12-03',
  entries: [
    {
      song: {
        title: 'Teste',
        artist: '',
        originalKey: 'C',
        currentKey: 'D',
        capo: 2,
        content: '[C]letra',
        rhythm: '',
        tempo: 80,
      },
      key: 'G',
      capo: 3,
    },
  ],
};

test('shares the lyrics and playback overrides without favorite state', () => {
  const copy = decodeRepertoire('Repertório recebido\n' + encodeRepertoire(repertoire));
  expect(copy.name).toBe(repertoire.name);
  expect(copy.entries[0]).toMatchObject(repertoire.entries[0]);
  expect(copy.entries[0].song.favorite).toBe(false);
});

test('rejects invalid dates, malformed messages and invalid keys', () => {
  expect(() => decodeRepertoire('inválido')).toThrow();
  expect(() => decodeRepertoire(encodeRepertoire({ ...repertoire, date: '2026-02-30' }))).toThrow();
  expect(() =>
    decodeRepertoire(encodeRepertoire({ ...repertoire, entries: [{ ...repertoire.entries[0], key: 'Z' }] })),
  ).toThrow();
});
