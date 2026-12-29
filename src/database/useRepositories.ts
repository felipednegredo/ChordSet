import { useSQLiteContext } from 'expo-sqlite';
import { useMemo } from 'react';

import { createPracticeRepository } from '../features/learn/practiceRepository';
import { type BackupRepository, createBackupRepository } from '../features/backup/backupRepository';
import { createRepertoireRepository } from '../features/repertoires/repertoireRepository';
import { createSongRepository } from '../features/songs/songRepository';
import type { RepertoireRepository, SongRepository } from '../types';

export interface Repositories {
  practice: ReturnType<typeof createPracticeRepository>;
  songs: SongRepository;
  repertoires: RepertoireRepository;
  backup: BackupRepository;
}

/** Screens get data access through this hook instead of writing SQL. */
export function useRepositories(): Repositories {
  const db = useSQLiteContext();
  return useMemo(
    () => ({
      practice: createPracticeRepository(db),
      songs: createSongRepository(db),
      repertoires: createRepertoireRepository(db),
      backup: createBackupRepository(db),
    }),
    [db],
  );
}
