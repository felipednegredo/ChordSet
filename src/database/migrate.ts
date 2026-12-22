import { backupDatabaseAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { PRE_UPDATE_DATABASE_NAME, TRASH_DAYS } from './constants';
import { type Migration, MIGRATIONS } from './migrations';
import { AppError, logError } from '../services/errors';

/** Keeps the database as it was, in a separate file, before changing its structure. */
export async function copyDatabase(db: SQLiteDatabase): Promise<void> {
  const copy = await openDatabaseAsync(PRE_UPDATE_DATABASE_NAME, { useNewConnection: true });
  try {
    await backupDatabaseAsync({ sourceDatabase: db, destDatabase: copy });
  } finally {
    await copy.closeAsync();
  }
}

/**
 * Applies pending migrations using SQLite's `PRAGMA user_version` as the schema
 * version. They all run in one transaction: if any fails, the database goes back
 * to exactly what it was.
 */
export async function runMigrations(
  db: SQLiteDatabase,
  migrations: Migration[] = MIGRATIONS,
  copy: (db: SQLiteDatabase) => Promise<void> = copyDatabase,
): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;

  const pending = [...migrations]
    .sort((a, b) => a.version - b.version)
    .filter((m) => m.version > currentVersion);
  if (pending.length === 0) return currentVersion;

  // Version 0 is a new install: there is nothing to keep.
  if (currentVersion > 0) {
    // The transaction below already protects the data, so a failed copy (e.g. no space) does not lock the app.
    await copy(db).catch((error) => logError('copyDatabase', error));
  }

  let current = pending[0];
  try {
    await db.withTransactionAsync(async () => {
      for (const migration of pending) {
        current = migration;
        await migration.up(db);
      }
      // PRAGMA does not accept bound parameters; version is a trusted integer.
      await db.execAsync(`PRAGMA user_version = ${Math.floor(current.version)}`);
    });
  } catch (error) {
    throw new AppError(
      `Não foi possível atualizar o banco de dados (${current.name}). Suas cifras continuam guardadas, como estavam.`,
      'database',
      error,
    );
  }
  return current.version;
}

/** Permanently removes what has been in the trash for more than {@link TRASH_DAYS}. */
export async function purgeExpiredTrash(db: SQLiteDatabase, now: Date = new Date()): Promise<void> {
  const limit = new Date(now.getTime() - TRASH_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await db.runAsync('DELETE FROM songs WHERE deleted_at < ?', limit);
  await db.runAsync('DELETE FROM repertoires WHERE deleted_at < ?', limit);
}

/** Called by `<SQLiteProvider onInit>` before any screen touches the database. */
export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await runMigrations(db);
  await purgeExpiredTrash(db).catch((error) => logError('purgeExpiredTrash', error));
}
