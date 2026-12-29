import type { SQLiteDatabase } from 'expo-sqlite';
import { toIsoDate } from '../../services/dates';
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
}

export function createPracticeRepository(db: SQLiteDatabase) {
  return {
    async save(s: Session) {
      await db.runAsync(
        'INSERT INTO practice (song_id,day,exercise,bpm,score,hits,evaluated,total,completed) VALUES (?,?,?,?,?,?,?,?,?)',
        s.songId,
        s.day,
        s.exercise,
        s.bpm,
        s.score,
        s.hits,
        s.evaluated,
        s.total,
        Number(s.completed),
      );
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
