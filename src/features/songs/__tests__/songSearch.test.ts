import type { SongSummary } from '../../../types';
import { searchSongs } from '../songSearch';

let count = 0;
const song = (title: string, content: string, extra: Partial<SongSummary> = {}): SongSummary => ({
  id: `song-${(count += 1)}`,
  title,
  artist: '',
  originalKey: 'G',
  currentKey: 'G',
  capo: 0,
  content,
  favorite: false,
  createdAt: '2026',
  updatedAt: '2026',
  ...extra,
});
const titles = (songs: SongSummary[]) => songs.map(({ title }) => title);

const library = [
  song('Beira do rio', '{comment: violão dedilhado}\n[G]Quando a noi[D/F#]te, chegar [Em]devagar'),
  song('Noite clara', '[C]Outra letra'),
  song('Vento', 'G        Bb\nToca o violão pra mim\n# noite escondida', { artist: 'João Só' }),
];

describe('searchSongs', () => {
  it('puts titles before lyrics and shows the verse', () => {
    const found = searchSongs(library, { text: 'noite' });
    expect(titles(found)).toEqual(['Noite clara', 'Beira do rio']);
    expect(found[0].match).toBeUndefined();
    const { line, start, end } = found[1].match!;
    expect(line).toBe('Quando a noite, chegar devagar');
    expect(line.slice(start, end)).toBe('noite');
  });

  it('ignores accents, capitals, signs and chords inside words', () => {
    const [found] = searchSongs(library, { text: ' Noíte CHEGAR ' });
    const { line, start, end } = found.match!;
    expect(line.slice(start, end)).toBe('noite, chegar');
    expect(titles(searchSongs(library, { text: 'violao' }))).toEqual(['Vento']);
    expect(titles(searchSongs(library, { text: 'joao so' }))).toEqual(['Vento']);
  });

  it('marks the right part when accents are separate characters', () => {
    const [found] = searchSongs([song('X', 'o coração é meu'.normalize('NFD'))], { text: 'coracao' });
    const { line, start, end } = found.match!;
    expect(line.slice(start, end).normalize('NFC')).toBe('coração');
  });

  it('looks only where it was asked to', () => {
    expect(titles(searchSongs(library, { text: 'noite', field: 'title' }))).toEqual(['Noite clara']);
    expect(titles(searchSongs(library, { text: 'noite', field: 'lyrics' }))).toEqual(['Beira do rio']);
    expect(searchSongs(library, { text: 'noite', field: 'artist' })).toEqual([]);
    // Two letters are in almost every lyric.
    expect(titles(searchSongs(library, { text: 'no' }))).toEqual(['Noite clara']);
  });

  it('never shows a line of chords as a verse', () => {
    expect(searchSongs([song('X', 'G  D  Em7\nletra')], { text: 'd em7' })).toEqual([]);
  });

  it('returns everything for an empty search', () => {
    expect(searchSongs(library, { text: '  ' })).toBe(library);
  });

  it('finds chords as they are shown, however they are written', () => {
    const find = (text: string, songs = library) => titles(searchSongs(songs, { text, field: 'chords' }));
    expect(find('em, D/F#')).toEqual(['Beira do rio']);
    expect(find('A#')).toEqual(['Vento']);
    expect(find('G C')).toEqual([]);
    expect(find('refrão')).toEqual([]);
    // Written in G, played in A with a capo on the 2nd fret: the shapes are of G again.
    expect(find('G', [song('Capo', '[G]a', { currentKey: 'A', capo: 2 })])).toEqual(['Capo']);
    expect(find('G', [song('Tom', '[G]a', { currentKey: 'A' })])).toEqual([]);
  });

  it('notices that a song changed', () => {
    const before = song('X', '[G]velha');
    expect(searchSongs([before], { text: 'velha' })).toHaveLength(1);
    const after = { ...before, content: '[C]nova', updatedAt: '2027' };
    expect(searchSongs([after], { text: 'velha' })).toEqual([]);
    expect(searchSongs([after], { text: 'C', field: 'chords' })).toHaveLength(1);
  });
});
