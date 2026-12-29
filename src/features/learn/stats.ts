import type { BackupPractice } from '../backup/format';
import { streak } from './progress';
import { collectChords, parseChordSheet } from '../chords';

export interface Attempt {
  chord: string;
  hit: boolean;
  instrument: string;
}
export const levels = ['Não estudado', 'Conhecendo', 'Praticando', 'Consistente', 'Dominado', 'Fluente'];
export function points(hits: number, total: number) {
  return 5 + Math.round((10 * hits) / total);
}
export function difficulty(content: string) {
  const shapes = collectChords(parseChordSheet(content));
  if (!shapes.length) return 'Sem acordes';
  const complex = shapes.filter((s) => !/^[A-G]m?7?$/.test(s)).length;
  return shapes.length > 8 || complex >= 3
    ? 'Avançada'
    : shapes.length > 4 || complex > 0
      ? 'Intermediária'
      : 'Básica';
}
export function summarize(rows: BackupPractice[], today: string, instrument: string) {
  const sessions = rows.filter((r) => r.day <= today && r.completed && r.evaluated > 0);
  const days = new Map<string, number>();
  const songs = new Map<string, BackupPractice>();
  const chords = new Map<string, { days: Set<string>; hits: number; count: number; bpm: number }>();
  let xp = 0;
  for (const r of sessions) {
    days.set(r.day, (days.get(r.day) ?? 0) + 1);
    xp += points(r.hits, r.total);
    if (r.song_id && !songs.has(r.song_id)) songs.set(r.song_id, r);
    for (const a of JSON.parse(r.detail) as Attempt[]) {
      if (a.instrument !== instrument) continue;
      const c = chords.get(a.chord) ?? { days: new Set<string>(), hits: 0, count: 0, bpm: 0 };
      c.days.add(r.day);
      c.count++;
      if (a.hit) {
        c.hits++;
        c.bpm = Math.max(c.bpm, r.bpm ?? 0);
      }
      chords.set(a.chord, c);
    }
  }
  const mastery = Array.from(chords, ([chord, c]) => {
    const accuracy = c.hits / c.count;
    const level =
      c.days.size >= 7 && accuracy >= 0.95 && c.bpm >= 100
        ? 5
        : c.days.size >= 5 && accuracy >= 0.9
          ? 4
          : c.days.size >= 3 && accuracy >= 0.8
            ? 3
            : c.days.size >= 2
              ? 2
              : 1;
    return { chord, level, percent: Math.round(accuracy * 100), bpm: c.bpm, days: c.days.size };
  }).sort((a, b) => a.level - b.level || a.percent - b.percent);
  const chain = streak([...days.keys()], today);
  const week = chain.week.map((d) => ({ ...d, count: days.get(d.date) ?? 0 }));
  const month = [...days].filter(([d]) => d.startsWith(today.slice(0, 7)));
  const badges = [
    sessions.length && 'Primeiro treino',
    chain.best >= 7 && 'Semana completa',
    mastery.some((c) => c.level >= 4) && 'Acorde dominado',
    sessions.some((r) => r.hits === r.total && r.total >= 4) && 'Quatro ou mais sem errar',
  ].filter(Boolean);
  return {
    xp,
    week,
    chain,
    mastery,
    songs,
    badges,
    days,
    today: days.get(today) ?? 0,
    month: month.length,
    total: sessions.length,
  };
}
