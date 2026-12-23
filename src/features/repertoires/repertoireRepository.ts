import type { SQLiteDatabase } from 'expo-sqlite';

import {
  mapRepertoire,
  mapRepertoireEntry,
  type RepertoireEntryRow,
  type RepertoireRow,
  type SongSummaryRow,
} from '../../database/rows';
import { createTrashActions } from '../../database/trash';
import { nowIso } from '../../services/dates';
import { NotFoundError, ValidationError } from '../../services/errors';
import { createId } from '../../services/id';
import type { RepertoireInput, RepertoireRepository, RepertoireSummary } from '../../types';
import { clampCapo, isValidKey } from '../chords';
import { insertSong } from '../songs/songRepository';

/** A reminder to read at a glance, not a text. */
export const MAX_NOTE_LENGTH = 200;

const ENTRY_SELECT = `
  SELECT rs.id AS entry_id, rs.repertoire_id, rs.song_id, rs.position,
         rs.key AS entry_key, rs.capo AS entry_capo, rs.note AS entry_note,
         s.id, s.title, s.artist, s.original_key, s.current_key, s.capo, s.content, s.favorite, s.created_at, s.updated_at
  FROM repertoire_songs rs
  JOIN songs s ON s.id = rs.song_id AND s.deleted_at IS NULL`;

function validateInput(input: RepertoireInput): RepertoireInput {
  const name = input.name.trim();
  if (!name) throw new ValidationError('Informe o nome do repertório.');
  if (input.date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    throw new ValidationError('Data inválida.');
  }
  return { name, date: input.date };
}

const cleanNote = (note: string) => note.trim().slice(0, MAX_NOTE_LENGTH);

/** SQLite implementation of {@link RepertoireRepository}. */
export function createRepertoireRepository(db: SQLiteDatabase): RepertoireRepository {
  const touch = (repertoireId: string) =>
    db.runAsync('UPDATE repertoires SET updated_at = ? WHERE id = ?', nowIso(), repertoireId);

  const repository: RepertoireRepository = {
    async list() {
      const rows = await db.getAllAsync<RepertoireRow & { song_count: number }>(`
        SELECT r.*, (
          SELECT COUNT(*) FROM repertoire_songs rs
          JOIN songs s ON s.id = rs.song_id AND s.deleted_at IS NULL
          WHERE rs.repertoire_id = r.id
        ) AS song_count
        FROM repertoires r
        WHERE r.deleted_at IS NULL
        ORDER BY CASE WHEN r.date IS NULL THEN 1 ELSE 0 END, r.date DESC, r.created_at DESC`);
      return rows.map<RepertoireSummary>((row) => ({ ...mapRepertoire(row), songCount: row.song_count }));
    },

    async getById(id) {
      const row = await db.getFirstAsync<RepertoireRow>(
        'SELECT * FROM repertoires WHERE id = ? AND deleted_at IS NULL',
        id,
      );
      return row ? mapRepertoire(row) : null;
    },

    async create(input) {
      const data = validateInput(input);
      const id = createId();
      const now = nowIso();
      await db.runAsync(
        'INSERT INTO repertoires (id, name, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        id,
        data.name,
        data.date,
        now,
        now,
      );
      return { id, name: data.name, date: data.date, createdAt: now, updatedAt: now };
    },

    async update(id, input) {
      const data = validateInput(input);
      const result = await db.runAsync(
        'UPDATE repertoires SET name = ?, date = ?, updated_at = ? WHERE id = ?',
        data.name,
        data.date,
        nowIso(),
        id,
      );
      if (result.changes === 0) throw new NotFoundError('Repertório', id);
      const updated = await repository.getById(id);
      if (!updated) throw new NotFoundError('Repertório', id);
      return updated;
    },

    async duplicate(sourceId, input) {
      const data = validateInput(input);
      if (!(await repository.getById(sourceId))) throw new NotFoundError('Repertório', sourceId);
      const entries = await repository.listEntries(sourceId);
      const id = createId();
      const now = nowIso();
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          'INSERT INTO repertoires (id, name, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
          id,
          data.name,
          data.date,
          now,
          now,
        );
        for (const [position, { songId, key, capo, note }] of entries.entries()) {
          await db.runAsync(
            'INSERT INTO repertoire_songs (id, repertoire_id, song_id, position, key, capo, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
            createId(),
            id,
            songId,
            position,
            key,
            capo,
            note,
          );
        }
      });
      return { id, name: data.name, date: data.date, createdAt: now, updatedAt: now };
    },

    async importShared(input) {
      const data = validateInput(input);
      const id = createId();
      const now = nowIso();
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          'INSERT INTO repertoires (id, name, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
          id,
          data.name,
          data.date,
          now,
          now,
        );
        // The same song may appear twice in a setlist: it is saved once.
        const saved = new Map<string, string>();
        for (const [position, { song, key, capo, note = '' }] of input.entries.entries()) {
          const fingerprint = JSON.stringify(song);
          const songId = saved.get(fingerprint) ?? (await insertSong(db, song));
          saved.set(fingerprint, songId);
          await db.runAsync(
            'INSERT INTO repertoire_songs (id, repertoire_id, song_id, position, key, capo, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
            createId(),
            id,
            songId,
            position,
            key,
            capo,
            cleanNote(note),
          );
        }
      });
      return { id, name: data.name, date: data.date, createdAt: now, updatedAt: now };
    },

    ...createTrashActions(db, 'repertoires'),

    async listEntries(repertoireId) {
      const rows = await db.getAllAsync<RepertoireEntryRow & SongSummaryRow>(
        `${ENTRY_SELECT} WHERE rs.repertoire_id = ? ORDER BY rs.position ASC`,
        repertoireId,
      );
      return rows.map(mapRepertoireEntry);
    },

    async getEntry(entryId) {
      const row = await db.getFirstAsync<RepertoireEntryRow & SongSummaryRow>(
        `${ENTRY_SELECT} WHERE rs.id = ?`,
        entryId,
      );
      return row ? mapRepertoireEntry(row) : null;
    },

    async addSongs(repertoireId, songIds) {
      if (songIds.length === 0) return;
      await db.withTransactionAsync(async () => {
        const row = await db.getFirstAsync<{ max_position: number | null }>(
          'SELECT MAX(position) AS max_position FROM repertoire_songs WHERE repertoire_id = ?',
          repertoireId,
        );
        let position = (row?.max_position ?? -1) + 1;
        for (const songId of songIds) {
          await db.runAsync(
            'INSERT INTO repertoire_songs (id, repertoire_id, song_id, position, key, capo) VALUES (?, ?, ?, ?, NULL, NULL)',
            createId(),
            repertoireId,
            songId,
            position,
          );
          position += 1;
        }
        await touch(repertoireId);
      });
    },

    async removeEntry(entryId) {
      const entry = await db.getFirstAsync<{ repertoire_id: string }>(
        'SELECT repertoire_id FROM repertoire_songs WHERE id = ?',
        entryId,
      );
      if (!entry) return;
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM repertoire_songs WHERE id = ?', entryId);
        // Keep positions contiguous (0..n-1) so ordering stays predictable.
        const remaining = await db.getAllAsync<{ id: string }>(
          'SELECT id FROM repertoire_songs WHERE repertoire_id = ? ORDER BY position ASC',
          entry.repertoire_id,
        );
        for (let index = 0; index < remaining.length; index += 1) {
          await db.runAsync(
            'UPDATE repertoire_songs SET position = ? WHERE id = ?',
            index,
            remaining[index].id,
          );
        }
        await touch(entry.repertoire_id);
      });
    },

    async reorder(repertoireId, entryIds) {
      await db.withTransactionAsync(async () => {
        const existing = await db.getAllAsync<{ id: string; hidden: number }>(
          `SELECT rs.id, s.deleted_at IS NOT NULL AS hidden FROM repertoire_songs rs
           JOIN songs s ON s.id = rs.song_id WHERE rs.repertoire_id = ? ORDER BY rs.position ASC`,
          repertoireId,
        );
        const known = new Set(existing.filter((row) => !row.hidden).map((row) => row.id));
        if (known.size !== entryIds.length || !entryIds.every((id) => known.has(id))) {
          throw new ValidationError('A lista de músicas mudou. Atualize e tente novamente.');
        }
        // Songs in the trash keep their place in the list, in case they come back.
        const visible = [...entryIds];
        const order = existing.map((row) => (row.hidden ? row.id : visible.shift()!));
        for (let index = 0; index < order.length; index += 1) {
          await db.runAsync('UPDATE repertoire_songs SET position = ? WHERE id = ?', index, order[index]);
        }
        await touch(repertoireId);
      });
    },

    async updateEntryOverrides(entryId, { key, capo, note }) {
      const values: Record<string, string | number | null> = {};
      if (key !== undefined) {
        if (key !== null && !isValidKey(key)) throw new ValidationError('Tom inválido.');
        values.key = key;
      }
      if (capo !== undefined) values.capo = capo === null ? null : clampCapo(capo);
      if (note !== undefined) values.note = cleanNote(note);
      const columns = Object.keys(values);
      if (columns.length === 0) return;
      // No transaction: quick taps on the key run this again before the last one is done.
      await db.runAsync(
        `UPDATE repertoire_songs SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`,
        [...Object.values(values), entryId],
      );
      // The date of the repertoire decides which version wins when a backup is restored.
      await db.runAsync(
        'UPDATE repertoires SET updated_at = ? WHERE id = (SELECT repertoire_id FROM repertoire_songs WHERE id = ?)',
        nowIso(),
        entryId,
      );
    },

    async listIdsContainingSong(songId) {
      const rows = await db.getAllAsync<{ repertoire_id: string }>(
        'SELECT DISTINCT repertoire_id FROM repertoire_songs WHERE song_id = ?',
        songId,
      );
      return rows.map((row) => row.repertoire_id);
    },
  };

  return repository;
}
