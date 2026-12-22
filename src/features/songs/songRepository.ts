import type { SQLiteDatabase } from 'expo-sqlite';

import { createTrashActions } from '../../database/trash';
import { mapSong, mapSongSummary, type SongRow, type SongSummaryRow } from '../../database/rows';
import { nowIso } from '../../services/dates';
import { NotFoundError } from '../../services/errors';
import { createId } from '../../services/id';
import { normalizeForSearch } from '../../services/text';
import type { Song, SongInput, SongQuery, SongRepository, SongSummary } from '../../types';
import { clampTempo, normalizePatternText } from '../rhythm/pattern';
import { validateSongInput } from './songValidation';

const SUMMARY_COLUMNS =
  'id, title, artist, original_key, current_key, capo, content, favorite, created_at, updated_at';

function matches(song: SongSummary, text: string, field: SongQuery['field']): boolean {
  const title = normalizeForSearch(song.title);
  const artist = normalizeForSearch(song.artist);
  if (field === 'title') return title.includes(text);
  if (field === 'artist') return artist.includes(text);
  return title.includes(text) || artist.includes(text);
}

/** Validates and inserts a song, returning its id. */
export async function insertSong(db: SQLiteDatabase, input: SongInput): Promise<string> {
  const data = validateSongInput(input);
  const id = createId();
  const now = nowIso();
  await db.runAsync(
    `INSERT INTO songs (id, title, artist, original_key, current_key, capo, content, rhythm, tempo, source_url, favorite,
     created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    data.title,
    data.artist,
    data.originalKey,
    data.currentKey,
    data.capo,
    data.content,
    data.rhythm,
    data.tempo,
    input.sourceUrl ?? '',
    data.favorite ? 1 : 0,
    now,
    now,
  );
  return id;
}

/** SQLite implementation of {@link SongRepository}. */
export function createSongRepository(db: SQLiteDatabase): SongRepository {
  async function getByIdOrThrow(id: string): Promise<Song> {
    const row = await db.getFirstAsync<SongRow>('SELECT * FROM songs WHERE id = ?', id);
    if (!row) throw new NotFoundError('Cifra', id);
    return mapSong(row);
  }

  return {
    async list(query = {}) {
      const where = query.favoritesOnly ? 'AND favorite = 1' : '';
      const rows = await db.getAllAsync<SongSummaryRow>(
        `SELECT ${SUMMARY_COLUMNS} FROM songs WHERE deleted_at IS NULL ${where} ORDER BY title COLLATE NOCASE ASC`,
      );
      const songs = rows.map(mapSongSummary);
      const text = normalizeForSearch(query.text ?? '');
      // Filtering in JS keeps searches accent-insensitive (SQLite LIKE is ASCII-only).
      return text ? songs.filter((song) => matches(song, text, query.field ?? 'all')) : songs;
    },

    async getById(id) {
      const row = await db.getFirstAsync<SongRow>(
        'SELECT * FROM songs WHERE id = ? AND deleted_at IS NULL',
        id,
      );
      return row ? mapSong(row) : null;
    },

    async create(input) {
      return getByIdOrThrow(await insertSong(db, input));
    },

    async update(id, input) {
      const data = validateSongInput(input);
      const result = await db.runAsync(
        `UPDATE songs SET title = ?, artist = ?, original_key = ?, current_key = ?, capo = ?, content = ?,
         rhythm = ?, tempo = ?, favorite = COALESCE(?, favorite), updated_at = ? WHERE id = ?`,
        data.title,
        data.artist,
        data.originalKey,
        data.currentKey,
        data.capo,
        data.content,
        data.rhythm,
        data.tempo,
        input.favorite === undefined ? null : input.favorite ? 1 : 0,
        nowIso(),
        id,
      );
      if (result.changes === 0) throw new NotFoundError('Cifra', id);
      return getByIdOrThrow(id);
    },

    async setFavorite(id, favorite) {
      await db.runAsync(
        'UPDATE songs SET favorite = ?, updated_at = ? WHERE id = ?',
        favorite ? 1 : 0,
        nowIso(),
        id,
      );
    },

    async setCurrentKey(id, key) {
      await db.runAsync('UPDATE songs SET current_key = ?, updated_at = ? WHERE id = ?', key, nowIso(), id);
    },

    async setCapo(id, capo) {
      await db.runAsync('UPDATE songs SET capo = ?, updated_at = ? WHERE id = ?', capo, nowIso(), id);
    },

    async setRhythm(id, rhythm, tempo) {
      await db.runAsync(
        'UPDATE songs SET rhythm = ?, tempo = ?, updated_at = ? WHERE id = ?',
        normalizePatternText(rhythm),
        tempo === null ? null : clampTempo(tempo),
        nowIso(),
        id,
      );
    },

    async countCreatedAfter(date) {
      const row = await db.getFirstAsync<{ total: number }>(
        'SELECT COUNT(*) AS total FROM songs WHERE deleted_at IS NULL AND created_at > ?',
        date ?? '',
      );
      return row?.total ?? 0;
    },

    ...createTrashActions(db, 'songs'),
  };
}
