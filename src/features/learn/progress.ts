import { toIsoDate } from '../../services/dates';
import { grade, type Take, type Target, type Timing } from './exercise';

export interface Run {
  targets: Target[];
  timing: Timing[] | null;
  bpm: number;
}

// Local calendar dates are captured at completion. Never divide elapsed time by 24h (DST).
function shift(day: string, by: number) {
  const [y, m, d] = day.split('-').map(Number);
  return toIsoDate(new Date(y, m - 1, d + by, 12));
}

export function streak(days: string[], today: string) {
  const practiced = new Set(days.filter((day) => day <= today));
  const protectedDays = new Set<string>();
  let current = 0,
    best = 0,
    reserve = false,
    count = 0,
    last = '';
  function bridge(until: string) {
    if (!last || shift(last, 1) === until) return;
    if (reserve && shift(last, 2) === until) {
      protectedDays.add(shift(last, 1));
      reserve = false;
    } else current = 0;
  }
  for (const day of [...practiced].sort()) {
    bridge(day);
    current++;
    best = Math.max(best, current);
    if (++count % 7 === 0) reserve = true;
    last = day;
  }
  const done = practiced.has(today);
  if (!done) bridge(today);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = shift(today, i - 6);
    return { date, done: practiced.has(date), protected: protectedDays.has(date) };
  });
  return { current, best, reserve, done, week };
}

export function evaluate(run: Run, takes: (Take | undefined)[]) {
  const rows = grade(run.targets, takes, run.timing, run.bpm);
  const usable = rows.filter((r) => r.take?.correct != null);
  const hits = usable.filter((r) => r.take?.correct).length;
  const tolerance = Math.min(150, 12000 / run.bpm);
  const intervals = rows.filter(
    (r, i) => r.delta !== null && r.take?.correct != null && rows[i - 1]?.take?.correct != null,
  );
  const accurate = intervals.filter((r) => Math.abs(r.delta!) <= tolerance).length;
  const elapsed = intervals.reduce((s, r) => s + r.gap!, 0);
  const pulses = intervals.reduce((s, r) => s + run.timing![rows.indexOf(r) - 1].gap, 0);
  const clarity = usable.flatMap((r) => (r.take?.clarity != null ? [r.take.clarity] : []));
  const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : null);
  const pitchScore = pct(hits, usable.length);
  const onTime = usable.filter((r) => r.offset !== null && Math.abs(r.offset) <= tolerance).length;
  const timingScore = run.timing ? pct(onTime, usable.length) : null;
  const clearScore = clarity.length ? Math.round(clarity.reduce((a, b) => a + b, 0) / clarity.length) : null;
  const held = usable.filter((r) => r.holdError !== null);
  const holdScore = pct(held.filter((r) => Math.abs(r.holdError!) <= tolerance).length, held.length);
  const scores = [pitchScore, timingScore, clearScore, holdScore].filter((n): n is number => n !== null);
  const score = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const reliable = usable.length > 0 && usable.length >= rows.length * 0.8;
  // Missing audio is never a position error. Prefer a confirmed mismatch, then the largest timing error.
  const cost = (r: (typeof rows)[number]) =>
    r.take?.correct == null
      ? 0
      : (!r.take.correct ? 100000 : 0) +
        Math.max(0, Math.abs(r.offset ?? 0) - tolerance, Math.abs(r.holdError ?? 0) - tolerance);
  const worst = rows.reduce((best, r, i) => (cost(r) > cost(rows[best]) ? i : best), 0);
  const issue = rows[worst];
  const first = Math.max(0, worst - 1),
    end = Math.min(rows.length, first + 2);
  const canAdvance =
    !!run.timing && usable.length === rows.length && scores.every((n) => n >= 85) && run.bpm < 240;
  const advice = () => {
    if (!reliable)
      return 'Poucas entradas avaliadas. Toque sozinho, ajuste a distância do microfone e repita antes de mudar o andamento.';
    if (!issue.take?.correct)
      return `Passo ${worst + 1} · ${issue.target.label}: confira ${issue.target.midi === undefined ? 'a posição e toque cada corda separadamente' : 'a nota e a oitava no afinador'}.`;
    if (Math.abs(issue.holdError ?? 0) > tolerance)
      return `${issue.target.label}: ${issue.holdError! < 0 ? 'sustente o som por mais tempo' : 'solte a nota mais cedo'}. Conte os pulsos até a pausa.`;
    if (Math.abs(issue.offset ?? 0) > tolerance)
      return `${issue.target.label}: a entrada soou ${issue.offset! > 0 ? 'atrasada. Prepare a posição antes do pulso' : 'adiantada. Espere o pulso para tocar'}.`;
    if (usable.length < rows.length)
      return 'Repita o trecho com ataques separados para conferir as entradas que faltaram.';
    if (clearScore !== null && clearScore < 85)
      return 'O som ficou pouco estável. Deixe uma nota soar por vez e abafe as outras cordas.';
    return canAdvance
      ? 'Entradas firmes. Experimente subir o andamento.'
      : run.timing
        ? 'Trecho consistente. Experimente outro trecho.'
        : 'Trecho consistente. Experimente o metrônomo.';
  };
  return {
    rows,
    usable,
    hits,
    intervals,
    accurate,
    elapsed,
    pulses,
    timingScore,
    onTime,
    holdScore,
    clearScore,
    score,
    first,
    end,
    reliable,
    advice: advice(),
    focus: reliable && cost(issue) > 0,
    nextBpm: canAdvance ? Math.min(240, run.bpm + 5) : run.bpm,
  };
}
