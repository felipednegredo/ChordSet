import type {
  DeletedItem,
  Repertoire,
  RepertoireEntry,
  RepertoireEntryOverrides,
  RepertoireImport,
  RepertoireInput,
  RepertoireSummary,
  Song,
  SongInput,
  SongQuery,
  SongSummary,
} from './models';

/**
 * Repository contracts. The app talks to these interfaces only, so a future
 * cloud-synced or remote implementation can replace the SQLite one.
 */
/** Deleting is a two-step thing: `remove` sends to the trash, `purge` is for good. */
export interface TrashActions {
  remove(id: string): Promise<void>;
  /** Brings the item back exactly as it was, including its place in repertoires. */
  restore(id: string): Promise<void>;
  purge(id: string): Promise<void>;
  listDeleted(): Promise<DeletedItem[]>;
}

export interface SongRepository extends TrashActions {
  list(query?: SongQuery): Promise<SongSummary[]>;
  getById(id: string): Promise<Song | null>;
  importCopies(inputs: SongInput[]): Promise<void>;
  create(input: SongInput): Promise<Song>;
  update(id: string, input: SongInput): Promise<Song>;
  setFavorite(id: string, favorite: boolean): Promise<void>;
  /** Puts the song on top of the recent ones. Not an edit: `updatedAt` stays. */
  markOpened(id: string): Promise<void>;
  setCurrentKey(id: string, key: string): Promise<void>;
  setCapo(id: string, capo: number): Promise<void>;
  setRhythm(id: string, rhythm: string, tempo: number | null): Promise<void>;
  /** Songs added after a date; null counts all of them. */
  countCreatedAfter(date: string | null): Promise<number>;
}

export interface RepertoireRepository extends TrashActions {
  list(): Promise<RepertoireSummary[]>;
  getById(id: string): Promise<Repertoire | null>;
  create(input: RepertoireInput): Promise<Repertoire>;
  update(id: string, input: RepertoireInput): Promise<Repertoire>;
  /** New repertoire with the same songs, in the same order, with their keys, capos and notes. */
  duplicate(id: string, input: RepertoireInput): Promise<Repertoire>;
  /** Creates the repertoire and its songs together: either everything is saved or nothing is. */
  importShared(input: RepertoireImport): Promise<Repertoire>;

  listEntries(repertoireId: string): Promise<RepertoireEntry[]>;
  getEntry(entryId: string): Promise<RepertoireEntry | null>;
  addSongs(repertoireId: string, songIds: string[]): Promise<void>;
  removeEntry(entryId: string): Promise<void>;
  /** Persists a new order. `entryIds` must contain every entry of the repertoire. */
  reorder(repertoireId: string, entryIds: string[]): Promise<void>;
  /** Changes only what is given; the song in the library stays as it is. */
  updateEntryOverrides(entryId: string, changes: Partial<RepertoireEntryOverrides>): Promise<void>;
  /** Repertoires that already contain the song (used by "add to repertoire"). */
  listIdsContainingSong(songId: string): Promise<string[]>;
}
