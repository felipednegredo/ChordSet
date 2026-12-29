import { summarize, difficulty } from '../stats';
import { createBackupRepository } from '../../backup/backupRepository';
import { parseBackup, serializeBackup } from '../../backup/format';
import { toIsoDate } from '../../../services/dates';
import { runMigrations } from '../../../database/migrate';
import { openTestDatabase } from '../../../database/__tests__/testDatabase';
import { createPracticeRepository } from '../practiceRepository';
import { evaluate, streak } from '../progress';
import { melodyTargets, readRhythm } from '../exercise';
import { analyze } from '../listener';

let mockId = 0;
jest.mock('../../../services/id', () => ({ createId: () => String(++mockId) }));

const days = Array.from({ length: 7 }, (_, i) => '2026-12-' + (25 + i));
test('deduplicates practice days and preserves the streak until midnight', () => {
  expect(streak([...days, days[6]], '2027-01-01')).toMatchObject({
    current: 7,
    best: 7,
    reserve: true,
    done: false,
  });
  expect(streak([days[0], days[2]], days[2])).toMatchObject({ current: 1, best: 1, done: true });
});
test('uses a single shield without adding a practice day', () => {
  const s = streak(days, '2027-01-02');
  expect(s).toMatchObject({ current: 7, reserve: false, done: false });
  expect(s.week[5].protected).toBe(true);
  expect(streak([...days, '2027-01-02'], '2027-01-02')).toMatchObject({
    current: 8,
    best: 8,
    reserve: false,
  });
  expect(streak(days, '2027-01-03')).toMatchObject({ current: 0, best: 7 });
});
test('handles leap dates and ignores future days', () => {
  expect(streak(['2024-02-28', '2024-02-29', '2024-03-02'], '2024-03-01')).toMatchObject({
    current: 2,
    done: false,
  });
});
const run = { targets: melodyTargets('C4 D4'), timing: readRhythm('1', 2), bpm: 60 };
const first = { at: 0, end: 450, correct: true, clarity: 95 };
const second = { ...first, at: 1000, end: 1500 };
test('progresses only with reliable, on-time performance and respects upper limit', () => {
  expect(evaluate(run, [first, second])).toMatchObject({ nextBpm: 65, score: 98, focus: false });
  expect(evaluate({ ...run, timing: null }, [first, second]).nextBpm).toBe(60);
  expect(evaluate({ ...run, bpm: 239 }, [first, { ...second, at: 251 }]).nextBpm).toBe(240);
  expect(evaluate(run, [first, { ...second, at: 1300 }]).advice).toContain('atrasada');
  expect(evaluate(run, [first, { ...second, correct: false }])).toMatchObject({ nextBpm: 60, focus: true });
  expect(evaluate({ ...run, timing: readRhythm('1/1', 2) }, [first, second]).advice).toContain('sustente');
});
test('excludes inconclusive sound even when a pitch clarity value is supplied', () => {
  expect(evaluate(run, [{ ...first, correct: null }])).toMatchObject({
    score: null,
    reliable: false,
    focus: false,
    nextBpm: 60,
  });
  expect(evaluate(run, [first])).toMatchObject({ reliable: false, focus: false, nextBpm: 60 });
  expect(analyze(new Float32Array(1200), 12000, 440, run.targets[0]).hint).toContain('baixo');
  expect(analyze(new Float32Array(1200).fill(1), 12000, 440, run.targets[0]).hint).toContain('saturado');
});
test('history is per song, streak is shared, partial sessions and silence do not count', async () => {
  const db = openTestDatabase();
  await runMigrations(db);
  const songs = await db.getAllAsync<{ id: string }>('SELECT id FROM songs LIMIT 2');
  const repo = createPracticeRepository(db);
  const session = {
    songId: songs[0].id,
    day: toIsoDate(new Date()),
    exercise: 'Notas',
    bpm: 60,
    score: 0,
    hits: 0,
    evaluated: 1,
    total: 2,
    completed: false,
  };
  await repo.save(session);
  await repo.save({ ...session, completed: true, evaluated: 0, score: null });
  expect((await repo.progress(session.songId)).streak.current).toBe(0);
  await repo.save({ ...session, completed: true });
  const another = await repo.progress(songs[1].id);
  expect(another.recent).toHaveLength(0);
  expect(another.streak.current).toBe(1);
  expect((await repo.progress(session.songId)).recent).toHaveLength(3);
});

test('restores session identities once, including practice after a song was purged', async () => {
  const db = openTestDatabase();
  await runMigrations(db);
  const [{ id }] = await db.getAllAsync<{ id: string }>('SELECT id FROM songs');
  const practice = createPracticeRepository(db);
  const day = toIsoDate(new Date());
  const s = {
    day,
    songId: id,
    exercise: 'Acordes',
    bpm: 100,
    score: 100,
    hits: 1,
    evaluated: 1,
    total: 1,
    completed: true,
    detail: [{ chord: 'G', instrument: 'guitar', hit: true }],
  };
  await practice.save(s);
  await practice.save(s);
  const saved = await createBackupRepository(db).read();
  const text = serializeBackup({ ...saved, settings: {}, createdAt: day });
  const copy = parseBackup(text);
  const other = openTestDatabase();
  await runMigrations(other);
  const backup = createBackupRepository(other);
  await backup.restore(copy);
  await backup.restore(copy);
  const stats = await createPracticeRepository(other).stats('guitar');
  expect(stats).toMatchObject({
    today: 2,
    total: 2,
    xp: 30,
    chain: { current: 1 },
    mastery: [{ chord: 'G', days: 1, level: 1 }],
  });
  expect((await createPracticeRepository(other).stats('ukulele')).mastery).toHaveLength(0);
  const old = JSON.parse(text);
  old.version = 2;
  delete old.practice;
  delete old.counts.practice;
  await backup.restore(parseBackup(JSON.stringify(old)));
  expect((await backup.read()).practice).toHaveLength(2);
  const bad = JSON.parse(text);
  bad.practice[0].detail = '{}';
  expect(() => parseBackup(JSON.stringify(bad))).toThrow('danificado');
  await other.execAsync('PRAGMA foreign_keys=ON');
  await other.runAsync('DELETE FROM songs WHERE id=?', id);
  const after = await backup.read();
  expect(after.practice?.[0].song_id).toBeNull();
  expect(parseBackup(serializeBackup({ ...after, settings: {}, createdAt: day })).practice).toHaveLength(2);
});

test('mastery requires distinct days, accuracy and tempo', () => {
  const sessions = days.map((day) => ({
    day,
    id: day,
    song_id: 's',
    exercise: 'Acordes',
    bpm: 110,
    score: 100,
    hits: 1,
    evaluated: 1,
    total: 1,
    completed: 1,
    detail: JSON.stringify([{ chord: 'D', instrument: 'guitar', hit: true }]),
  }));
  expect(summarize(sessions, days[6], 'guitar').mastery[0].level).toBe(5);
  expect(
    summarize(
      sessions.map((s) => ({ ...s, bpm: 70 })),
      days[6],
      'guitar',
    ).mastery[0].level,
  ).toBe(4);
  expect(summarize(sessions, days[2], 'guitar').mastery[0].level).toBe(3);
  expect(difficulty('texto')).toBe('Sem acordes');
  expect(difficulty('[G]teste')).toBe('Básica');
});
