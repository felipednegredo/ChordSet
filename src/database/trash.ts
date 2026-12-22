import type { SQLiteDatabase } from 'expo-sqlite';

import { nowIso } from '../services/dates';
import type { DeletedItem, TrashActions } from '../types';

const DELETED_COLUMNS = {
  songs: 'id, title AS name, artist AS detail, deleted_at AS deletedAt',
  repertoires: "id, name, COALESCE(date, '') AS detail, deleted_at AS deletedAt",
};

/**
 * Trash shared by songs and repertoires. A deleted row keeps its links, so
 * restoring it also restores its place in every repertoire.
 */
export function createTrashActions(db: SQLiteDatabase, table: 'songs' | 'repertoires'): TrashActions {
  return {
    async remove(id) {
      await db.runAsync(
        `UPDATE ${table} SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL`,
        nowIso(),
        id,
      );
    },

    async restore(id) {
      await db.runAsync(`UPDATE ${table} SET deleted_at = NULL WHERE id = ?`, id);
    },

    async purge(id) {
      await db.runAsync(`DELETE FROM ${table} WHERE id = ? AND deleted_at IS NOT NULL`, id);
    },

    async listDeleted() {
      return db.getAllAsync<DeletedItem>(
        `SELECT ${DELETED_COLUMNS[table]} FROM ${table} WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC`,
      );
    },
  };
}
