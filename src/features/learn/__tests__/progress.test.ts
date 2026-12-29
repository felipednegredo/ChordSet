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
