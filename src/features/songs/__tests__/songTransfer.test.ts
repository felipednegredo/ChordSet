import { packSongs, unpackSongs, qrFrames, qrReader } from '../songTransfer';

const song = {
  title: 'Canção',
  artist: 'Teste',
  originalKey: 'G',
  currentKey: 'A',
  capo: 2,
  content: '[G]Texto 🎵',
  rhythm: '',
  tempo: 95,
  favorite: true,
  sourceUrl: 'private',
  id: 'private',
};

test('shares only musical data in selection order', () => {
  const other = { ...song, title: 'Outra' };
  const packet = packSongs([other, song]);
  expect(packet).not.toContain('private');
  expect(unpackSongs(packet).map((s) => s.title)).toEqual(['Outra', 'Canção']);
  expect(unpackSongs(packet)[1]).toMatchObject({ currentKey: 'A', capo: 2, tempo: 95, favorite: false });
});

test('one QR round-trips Unicode', () => {
  const packet = packSongs([song]);
  expect(qrReader()(qrFrames(packet)[0]).songs).toEqual(unpackSongs(packet));
});

test('multiple QR codes support repeats and reverse order', () => {
  const packet = packSongs([
    song,
    { ...song, content: Array.from({ length: 1000 }, (_, i) => i * i).join(' ') },
  ]);
  const frames = qrFrames(packet).reverse();
  expect(frames.length).toBeGreaterThan(1);
  const read = qrReader();
  expect(read(frames[0]).songs).toBeNull();
  expect(frames.map(read).pop()?.songs).toEqual(unpackSongs(packet));
  const mixed = qrReader();
  mixed(frames[0]);
  expect(() => mixed(qrFrames(packSongs([song]))[0])).toThrow();
});

test('rejects invalid files, partial imports and corrupt codes', () => {
  expect(() => unpackSongs('[]')).toThrow();
  expect(() => unpackSongs(packSongs([song, song]).replace('"capo":2', '"capo":999'))).toThrow();
  expect(() => qrReader()('CS1:0:1:1:AA==')).toThrow();
  expect(() => packSongs(Array(301).fill(song))).toThrow();
});
