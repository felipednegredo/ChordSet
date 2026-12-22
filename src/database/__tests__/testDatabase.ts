import type { SQLiteDatabase } from 'expo-sqlite';

interface NodeDatabase {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: unknown[]): unknown;
    get(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
  };
}

declare const process: {
  getBuiltinModule(id: 'node:sqlite'): { DatabaseSync: new (path: string) => NodeDatabase };
};

/**
 * Real SQLite (the one inside Node) behind the few expo-sqlite methods the app
 * uses, so migrations and repositories are tested with real SQL.
 */
export function openTestDatabase(): SQLiteDatabase {
  // Jest does not know "node:sqlite" yet, so it is loaded without going through its resolver.
  const { DatabaseSync: Database } = process.getBuiltinModule('node:sqlite');
  const db = new Database(':memory:');
  const values = (params: unknown[]) =>
    (params.length === 1 && Array.isArray(params[0]) ? params[0] : params) as unknown[];
  const plain = (row: unknown) => (row === undefined ? null : { ...(row as object) });

  const adapter = {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).run(...values(params)),
    getFirstAsync: async (sql: string, ...params: unknown[]) => plain(db.prepare(sql).get(...values(params))),
    getAllAsync: async (sql: string, ...params: unknown[]) =>
      db
        .prepare(sql)
        .all(...values(params))
        .map(plain),
    // Same behaviour as expo-sqlite.
    withTransactionAsync: async (task: () => Promise<void>) => {
      try {
        db.exec('BEGIN');
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
  db.exec('PRAGMA foreign_keys = ON');
  return adapter as unknown as SQLiteDatabase;
}
