import type { SQLiteDatabase } from 'expo-sqlite';

import { SEED_SONGS } from '../../database/seed';
import type { BackupData, BackupPractice, BackupEntry, BackupRepertoire, BackupSong } from './format';

const SONG_COLUMNS = [
  'id',
  'title',
  'artist',
  'original_key',
  'current_key',
  'capo',
  'content',
  'rhythm',
  'tempo',
  'source_url',
  'favorite',
  'created_at',
  'updated_at',
  'deleted_at',
] as const satisfies readonly (keyof BackupSong)[];
const REPERTOIRE_COLUMNS = [
  'id',
  'name',
  'date',
  'created_at',
  'updated_at',
  'deleted_at',
] as const satisfies readonly (keyof BackupRepertoire)[];
const ENTRY_COLUMNS = [
  'id',
  'repertoire_id',
  'song_id',
  'position',
  'key',
  'capo',
  'note',
] as const satisfies readonly (keyof BackupEntry)[];

/** What restoring will do, shown before the person confirms. */
export interface RestorePlan {
  newSongs: number;
  updatedSongs: number;
  /** Songs already here that are the same or were edited after the backup. */
  keptSongs: number;
  newRepertoires: number;
  updatedRepertoires: number;
}

export interface BackupRepository {
  read(): Promise<BackupData>;
  plan(data: BackupData): Promise<RestorePlan>;
  /** Merges a backup into the library in one transaction. Never deletes the person's songs. */
  restore(data: BackupData): Promise<void>;
}

type Stamp = { id: string; updated_at: string; deleted_at: string | null };
type Change = 'new' | 'update' | 'keep';

const lastChange = (row: Stamp) =>
  row.deleted_at !== null && row.deleted_at > row.updated_at ? row.deleted_at : row.updated_at;

/** The most recent edit wins; a tie keeps what is on the device. */
function decide(incoming: Stamp, local: Stamp | undefined): Change {
  if (!local) return 'new';
  // In the trash here but in use in the backup: restoring is asking for it back.
  if (local.deleted_at !== null && incoming.deleted_at === null) return 'update';
  return lastChange(incoming) > lastChange(local) ? 'update' : 'keep';
}

export function createBackupRepository(db: SQLiteDatabase): BackupRepository {
  const stamps = async (table: 'songs' | 'repertoires') => {
    const rows = await db.getAllAsync<Stamp>(`SELECT id, updated_at, deleted_at FROM ${table}`);
    return new Map(rows.map((row) => [row.id, row]));
  };

  const upsert = async <T extends object>(table: string, columns: readonly (keyof T & string)[], row: T) => {
    const updates = columns
      .filter((column) => column !== 'id')
      .map((column) => `${column} = excluded.${column}`);
    await db.runAsync(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})
       ON CONFLICT (id) DO UPDATE SET ${updates.join(', ')}`,
      columns.map((column) => row[column] as string | number | null),
    );
  };

  /** Example songs of a new install that nobody touched; the backup brings its own. */
  const removeUntouchedExamples = async (data: BackupData) => {
    const local = await db.getAllAsync<Pick<BackupSong, 'id' | 'title' | 'content'>>(
      `SELECT id, title, content FROM songs
       WHERE created_at = updated_at AND deleted_at IS NULL
         AND id NOT IN (SELECT song_id FROM repertoire_songs) AND id NOT IN (SELECT song_id FROM practice WHERE song_id IS NOT NULL)`,
    );
    const { total } = (await db.getFirstAsync<{ total: number }>('SELECT COUNT(*) AS total FROM songs'))!;
    const examples = local.filter((song) =>
      SEED_SONGS.some((seed) => seed.title === song.title && seed.content === song.content),
    );
    const incomingIds = new Set(data.songs.map((song) => song.id));
    const isNewInstall = examples.length === total;
    for (const example of examples) {
      const duplicated = data.songs.some(
        (song) => song.title === example.title && song.content === example.content,
      );
      if (!incomingIds.has(example.id) && (isNewInstall || duplicated)) {
        await db.runAsync('DELETE FROM songs WHERE id = ?', example.id);
      }
    }
  };

  return {
    async read() {
      return {
        practice: await db.getAllAsync<BackupPractice>(
          'SELECT uid AS id,song_id,day,exercise,bpm,score,hits,evaluated,total,completed,detail FROM practice ORDER BY id',
        ),
        songs: await db.getAllAsync<BackupSong>(`SELECT ${SONG_COLUMNS.join(', ')} FROM songs ORDER BY id`),
        repertoires: await db.getAllAsync<BackupRepertoire>(
          `SELECT ${REPERTOIRE_COLUMNS.join(', ')} FROM repertoires ORDER BY id`,
        ),
        entries: await db.getAllAsync<BackupEntry>(
          `SELECT ${ENTRY_COLUMNS.join(', ')} FROM repertoire_songs ORDER BY repertoire_id, position`,
        ),
      };
    },

    async plan(data) {
      const [songs, repertoires] = [await stamps('songs'), await stamps('repertoires')];
      const count = (rows: Stamp[], local: Map<string, Stamp>, change: Change) =>
        rows.filter((row) => decide(row, local.get(row.id)) === change).length;
      const inUse = data.songs.filter((song) => song.deleted_at === null);
      return {
        newSongs: count(inUse, songs, 'new'),
        updatedSongs: count(inUse, songs, 'update'),
        keptSongs: count(inUse, songs, 'keep'),
        newRepertoires: count(
          data.repertoires.filter((repertoire) => repertoire.deleted_at === null),
          repertoires,
          'new',
        ),
        updatedRepertoires: count(data.repertoires, repertoires, 'update'),
      };
    },

    async restore(data) {
      await db.withTransactionAsync(async () => {
        if (data.songs.length > 0) await removeUntouchedExamples(data);
        const songs = await stamps('songs');
        for (const song of data.songs) {
          if (decide(song, songs.get(song.id)) !== 'keep') await upsert('songs', SONG_COLUMNS, song);
        }
        for (const r of data.practice ?? []) {
          await db.runAsync(
            'INSERT INTO practice(uid,song_id,day,exercise,bpm,score,hits,evaluated,total,completed,detail) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(uid) DO NOTHING',
            r.id,
            r.song_id,
            r.day,
            r.exercise,
            r.bpm,
            r.score,
            r.hits,
            r.evaluated,
            r.total,
            r.completed,
            r.detail,
          );
        }
        const repertoires = await stamps('repertoires');
        for (const repertoire of data.repertoires) {
          if (decide(repertoire, repertoires.get(repertoire.id)) === 'keep') continue;
          await upsert('repertoires', REPERTOIRE_COLUMNS, repertoire);
          await db.runAsync('DELETE FROM repertoire_songs WHERE repertoire_id = ?', repertoire.id);
          for (const entry of data.entries.filter((item) => item.repertoire_id === repertoire.id)) {
            await upsert('repertoire_songs', ENTRY_COLUMNS, entry);
          }
        }
      });
    },
  };
}
