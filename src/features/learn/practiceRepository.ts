import type { SQLiteDatabase } from 'expo-sqlite';
import { toIsoDate } from '../../services/dates';
import { summarize, type Attempt } from './stats';
import type { BackupPractice } from '../backup/format';
import { streak } from './progress';

export interface Session {
  songId: string;
  day: string;
  exercise: string;
  bpm: number | null;
  score: number | null;
  hits: number;
  evaluated: number;
  total: number;
  completed: boolean;
  detail?: Attempt[];
}

export function createPracticeRepository(db: SQLiteDatabase) {
  return {
    async save(s: Session) {
      await db.runAsync(
        'INSERT INTO practice (song_id,day,exercise,bpm,score,hits,evaluated,total,completed,uid,detail) VALUES (?,?,?,?,?,?,?,?,?,lower(hex(randomblob(16))),?)',
        s.songId,
        s.day,
        s.exercise,
        s.bpm,
        s.score,
        s.hits,
        s.evaluated,
        s.total,
        Number(s.completed),
        JSON.stringify(s.detail ?? []),
      );
    },
    async latestScores() {
      const rows = await db.getAllAsync<{ song_id: string; score: number | null }>(
        'SELECT song_id,score FROM practice WHERE id IN (SELECT MAX(id) FROM practice WHERE completed=1 AND evaluated>0 AND song_id IS NOT NULL GROUP BY song_id)',
      );
      return new Map(rows.map((r) => [r.song_id, r.score]));
    },
    async stats(instrument: string) {
      const rows = await db.getAllAsync<BackupPractice>(
        'SELECT uid AS id,song_id,day,exercise,bpm,score,hits,evaluated,total,completed,detail FROM practice WHERE completed=1 AND evaluated>0 ORDER BY day DESC,practice.id DESC',
      );
      return summarize(rows, toIsoDate(new Date()), instrument);
    },
    async progress(songId: string) {
      const days = await db.getAllAsync<{ day: string }>(
        'SELECT DISTINCT day FROM practice WHERE completed=1 AND evaluated>0',
      );
      const recent = await db.getAllAsync<
        Omit<Session, 'songId' | 'completed'> & { id: number; completed: number }
      >(
        'SELECT id,day,exercise,bpm,score,hits,evaluated,total,completed FROM practice WHERE song_id=? ORDER BY id DESC LIMIT 20',
        songId,
      );
      return {
        streak: streak(
          days.map((r) => r.day),
          toIsoDate(new Date()),
        ),
        recent,
      };
    },
  };
}
