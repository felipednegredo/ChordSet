/** Domain models shared across features. Dates are ISO-8601 strings. */

export interface Song {
  id: string;
  title: string;
  artist: string;
  /** Key in which `content` is written. */
  originalKey: string;
  /** Key the musician wants to play by default (library setting). */
  currentKey: string;
  capo: number;
  /** Chord sheet in ChordPro-like format. */
  content: string;
  /** Strumming pattern in text notation (see `features/rhythm/pattern.ts`), '' when unset. */
  rhythm: string;
  /** Tempo in BPM for the strumming pattern, null when unset. */
  tempo: number | null;
  /** Web page the song was imported from, '' when unknown. */
  sourceUrl: string;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SongSummary = Omit<Song, 'rhythm' | 'tempo' | 'sourceUrl'>;

export interface SongInput {
  title: string;
  artist: string;
  originalKey: string;
  currentKey: string;
  capo: number;
  content: string;
  rhythm?: string;
  tempo?: number | null;
  sourceUrl?: string;
  favorite?: boolean;
}

/** Something that can still be recovered from the trash. */
export interface DeletedItem {
  id: string;
  name: string;
  detail: string;
  /** ISO date it was deleted. */
  deletedAt: string;
}

export type SongSearchField = 'all' | 'title' | 'artist';

export interface SongQuery {
  text?: string;
  field?: SongSearchField;
  favoritesOnly?: boolean;
}

export interface Repertoire {
  id: string;
  name: string;
  /** Optional event date, `YYYY-MM-DD`. */
  date: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RepertoireSummary extends Repertoire {
  songCount: number;
}

export interface RepertoireInput {
  name: string;
  date: string | null;
}

/** A song inside a repertoire. `key`/`capo` override the library values only for this setlist. */
export interface RepertoireEntry {
  id: string;
  repertoireId: string;
  songId: string;
  position: number;
  key: string | null;
  capo: number | null;
  /** What was agreed for this song in this setlist, '' when there is nothing. */
  note: string;
  song: SongSummary;
}

/** A repertoire received from someone else, written in one go. */
export interface RepertoireImport extends RepertoireInput {
  entries: { song: SongInput; key: string | null; capo: number | null; note?: string }[];
}

export interface RepertoireEntryOverrides {
  key: string | null;
  capo: number | null;
  note: string;
}
