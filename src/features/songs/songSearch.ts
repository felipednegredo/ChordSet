import type { SongMatch, SongQuery, SongSummary } from '../../types';
import { chordPitches, collectChords, isChordLine, mod12, parseChordSheet } from '../chords';
import { computePlaybackDisplay } from './playback';

/**
 * Search in the library: title, artist, lyrics and chords. The texts are already
 * loaded with the list, so they are searched in memory, ignoring accents,
 * punctuation and the chords written in the middle of the words.
 */

/** Shorter than this, almost every lyric would match. */
const MIN_LYRICS_QUERY = 3;

const ACCENTS = /[\u0300-\u036f]/g;
/** Signs that people do not type when searching. Line breaks are kept. */
const SIGNS = /[ \t\r\u00a0.,;:!?'"“”‘’´`()\-–—…/*_]+/g;

/** "Coração, não!" → "coracao nao ". */
function fold(text: string): string {
  return text.normalize('NFD').replace(ACCENTS, '').toLowerCase().replace(SIGNS, ' ');
}

/** Text without directives, comment lines, section names and inline chords. Keeps one line per line. */
function lyricsText(content: string): string {
  return content.replace(/^[^\S\n]*[{#].*$/gm, '').replace(/\[[^\]\n]*\]/g, '');
}

interface IndexedSong {
  /** Changes when the song does. */
  stamp: string;
  title: string;
  artist: string;
  lyrics: string;
  /** Chords as shown on the sheet; read only when someone searches for chords. */
  chords: Set<string> | null;
}

const index = new Map<string, IndexedSong>();

function indexed(song: SongSummary): IndexedSong {
  const stamp = `${song.updatedAt} ${song.currentKey} ${song.capo}`;
  let entry = index.get(song.id);
  if (entry?.stamp !== stamp) {
    entry = {
      stamp,
      title: fold(song.title),
      artist: fold(song.artist),
      lyrics: fold(lyricsText(song.content)),
      chords: null,
    };
    index.set(song.id, entry);
  }
  return entry;
}

/** Same sound, same text: "A#7M" and "Bbmaj7" are one chord. Null for what is not a chord. */
function chordSound(symbol: string, semitones = 0): string | null {
  const pitches = chordPitches(symbol);
  if (!pitches) return null;
  const move = (pitch: number) => mod12(pitch + semitones);
  const notes = pitches.pitchClasses.map(move).sort((a, b) => a - b);
  return `${move(pitches.root)}/${move(pitches.bass)}:${notes.join()}`;
}

function shownChords(song: SongSummary): Set<string> {
  const entry = indexed(song);
  if (!entry.chords) {
    const { semitones } = computePlaybackDisplay({
      originalKey: song.originalKey,
      soundingKey: song.currentKey,
      capo: song.capo,
    });
    const chords = collectChords(parseChordSheet(song.content));
    entry.chords = new Set(chords.map((chord) => chordSound(chord, semitones)!));
  }
  return entry.chords;
}

/** The part of a line that was found. Folding may drop or join signs, so it goes letter by letter. */
function locate(line: string, query: string): SongMatch {
  let folded = '';
  const origin: number[] = [];
  for (let i = 0; i < line.length; i += 1) {
    let piece = fold(line[i]);
    if (piece === ' ' && folded.endsWith(' ')) piece = '';
    for (let j = 0; j < piece.length; j += 1) origin.push(i);
    folded += piece;
  }
  const at = folded.indexOf(query);
  // Letters with separate accents ("a" + "~") keep the accent in the marked part.
  let end = at < 0 ? 0 : origin[at + query.length - 1] + 1;
  while (end > 0 && end < line.length && fold(line[end]) === '') end += 1;
  return { line, start: at < 0 ? 0 : origin[at], end };
}

function findInLyrics(song: SongSummary, query: string): SongMatch | null {
  if (!indexed(song).lyrics.includes(query)) return null;
  for (const raw of lyricsText(song.content).split('\n')) {
    if (fold(raw).includes(query) && !isChordLine(raw)) {
      return locate(raw.trim().replace(/\s+/g, ' '), query);
    }
  }
  return null;
}

/** Chords typed by the person: "em7, c9" → Em7 and C9. What is not a chord is left out. */
function typedChords(text: string): string[] {
  return text
    .split(/[\s,]+/)
    .map((token) => chordSound(token.charAt(0).toUpperCase() + token.slice(1)))
    .filter((sound) => sound !== null);
}

/**
 * Songs that match, in the order they came. When searching everywhere, the ones
 * found by title or artist come before the ones found by the lyrics.
 */
export function searchSongs(
  songs: SongSummary[],
  { text = '', field = 'all' }: Pick<SongQuery, 'text' | 'field'>,
): SongSummary[] {
  if (!text.trim()) return songs;
  if (field === 'chords') {
    const wanted = typedChords(text);
    if (wanted.length === 0) return [];
    return songs.filter((song) => wanted.every((chord) => shownChords(song).has(chord)));
  }

  const query = fold(text).trim();
  if (!query) return songs;
  const byName: SongSummary[] = [];
  const byLyrics: SongSummary[] = [];
  for (const song of songs) {
    const { title, artist } = indexed(song);
    const named =
      (field !== 'lyrics' && field !== 'artist' && title.includes(query)) ||
      (field !== 'lyrics' && field !== 'title' && artist.includes(query));
    if (named) {
      byName.push(song);
    } else if (field === 'lyrics' || (field === 'all' && query.length >= MIN_LYRICS_QUERY)) {
      const match = findInLyrics(song, query);
      if (match) byLyrics.push({ ...song, match });
    }
  }
  return [...byName, ...byLyrics];
}
