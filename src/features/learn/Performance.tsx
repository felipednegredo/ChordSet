import { PracticeCue } from './PracticeCue';
import {
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioStream,
  type AudioStreamBuffer,
} from 'expo-audio';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { AppText, Button } from '../../components';
import { radius, useTheme } from '../../theme';
import { getFingerings, type ChordInstrumentId } from '../chords';
import { ChordDiagram } from '../songs/components/ChordDiagram';
import { StreamClock } from '../rhythm/streamClock';
import { decodePcm } from '../tuner/pcm';
import { AttackListener, analyze } from './listener';
import type { Take } from './exercise';
import type { Run } from './progress';
interface Props {
  run: Run;
  instrument: ChordInstrumentId;
  left: boolean;
  a4: number;
  onFinish: (takes: (Take | undefined)[], completed: boolean) => void;
  onCancel: () => void;
}
export function Performance({ run, instrument, left, a4, onFinish, onCancel }: Props) {
  const { colors } = useTheme();
  const { targets, timing, bpm } = run;
  const beat = 60000 / bpm;
  const grid = useMemo(() => {
    let end = 0;
    const starts: number[] = [];
    for (const step of timing ?? []) {
      starts.push(end);
      end += step.gap * beat;
    }
    return { starts, end };
  }, [timing, beat]);
  const [current, setCurrent] = useState(0);
  const [pulse, setPulse] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [feedback, setFeedback] = useState<{ label: string; correct: boolean; offset: number | null } | null>(
    null,
  );
  const [message, setMessage] = useState('Preparando o microfone…');
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedAt = useRef<number | null>(null);
  const togglePause = useRef(() => {});
  const clock = useRef(new StreamClock());
  const listener = useRef<AttackListener | null>(null);
  const results = useRef<(Take | undefined)[]>([]);
  const finishEarly = useRef<() => void>(() => undefined);
  const onBuffer = useCallback((b: AudioStreamBuffer) => {
    if (!listener.current) return;
    const samples = decodePcm(b.data, 'float32', b.channels);
    clock.current.addBuffer(samples.length, b.sampleRate, b.timestamp * 1000, performance.now());
    // Keep the stream clock continuous, but ignore notes while the exercise is paused.
    listener.current.push(pausedAt.current === null ? samples : samples.fill(0), b.sampleRate);
  }, []);
  const { stream } = useAudioStream({ sampleRate: 48000, channels: 1, encoding: 'float32', onBuffer });
  useEffect(() => {
    let active = true,
      ownsAudio = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let cursor = 0,
      last = -1,
      origin = Infinity;
    const finish = (completed = true) => {
      if (!active || !listener.current) return;
      const ending = listener.current;
      listener.current = null;
      ending.finish();
      clearInterval(timer);
      onFinish([...results.current], completed);
    };
    togglePause.current = () => {
      const now = performance.now();
      if (pausedAt.current !== null) {
        origin += now - pausedAt.current;
        pausedAt.current = null;
        setPaused(false);
      } else {
        pausedAt.current = now;
        listener.current?.finish();
        setPaused(true);
      }
    };
    finishEarly.current = () => finish(false);
    const start = async () => {
      try {
        const permission = await requestRecordingPermissionsAsync();
        if (!active) return;
        if (!permission.granted) throw new Error('Permita o uso do microfone nas configurações do aparelho.');
        ownsAudio = true;
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        if (!active) return;
        results.current = [];
        clock.current.reset();
        listener.current = new AttackListener(
          (sampleTime, samples, rate) => {
            last = -1;
            const at = clock.current.toHostTime(sampleTime) - origin;
            if (at < (timing ? -Math.min(120, beat / 4) : 0)) return;
            let index = cursor;
            if (timing) {
              while (index + 1 < targets.length && at > (grid.starts[index] + grid.starts[index + 1]) / 2)
                index++;
              if (
                index >= targets.length ||
                Math.abs(at - grid.starts[index]) > Math.max(160, (timing[index].gap * beat) / 2)
              )
                return;
            }
            if (index >= targets.length) return;
            const result = analyze(samples, rate, a4, targets[index]);
            if (result.correct === null) {
              results.current[index] ??= { at, end: at, ...result };
              setFeedback(null);
              setMessage(result.hint ?? 'Som inconclusivo. Toque sozinho e repita.');
              return;
            }
            results.current[index] = { at, end: at, ...result };
            last = index;
            cursor = index + 1;
            setFeedback({
              label: targets[index].label,
              correct: result.correct,
              offset: timing ? at - grid.starts[index] : null,
            });
            setMessage(
              result.correct
                ? `${targets[index].label} reconhecido.`
                : `Confira a posição de ${targets[index].label}.`,
            );
            if (!timing) setCurrent(Math.min(cursor, targets.length - 1));
          },
          (end) => {
            const row = results.current[last];
            if (row) row.end = Math.max(row.at, clock.current.toHostTime(end) - origin);
            if (!timing && cursor === targets.length && active) {
              clearInterval(timer);
              timer = setTimeout(finish, 30);
            }
          },
        );
        await stream.start();
        if (!active) {
          stream.stop();
          return;
        }
        setReady(true);
        origin = performance.now() + (timing ? 4 * beat : 0);
        setMessage(timing ? 'Acompanhe o pulso visual.' : 'Toque uma vez e deixe soar.');
        if (timing)
          timer = setInterval(() => {
            if (pausedAt.current !== null) return;
            const at = performance.now() - origin;
            setElapsed(at);
            setPulse(Math.floor(at / beat));
            let i = 0;
            while (i + 1 < targets.length && grid.starts[i + 1] <= at) i++;
            setCurrent(i);
            if (at >= grid.end + 180) finish();
          }, 35);
      } catch (e) {
        if (active) {
          listener.current = null;
          setError(true);
          setMessage(e instanceof Error ? e.message : 'Falha ao abrir o microfone.');
        }
      }
    };
    void start();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && Number.isFinite(origin)) onCancel();
    });
    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
      listener.current = null;
      if (ownsAudio) {
        try {
          stream.stop();
        } catch {
          /* Already stopped. */
        }
        void setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      }
    };
  }, [a4, beat, grid, onCancel, onFinish, stream, targets, timing]);
  const target = targets[current];
  const fingering = target.shape ? getFingerings(target.shape, instrument)[0] : undefined;
  const progress = timing
    ? Math.max(0, Math.min(1, elapsed / Math.max(1, grid.end)))
    : (current + 1) / targets.length;
  const stepProgress = timing
    ? Math.max(0, Math.min(1, (elapsed - grid.starts[current]) / (timing[current].gap * beat)))
    : 0;
  return (
    <View style={{ gap: 16 }}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.raised, overflow: 'hidden' }}>
        <View style={{ height: 8, width: `${progress * 100}%`, backgroundColor: colors.tape }} />
      </View>
      <AppText variant="label">
        {paused ? 'Pausado · microfone ativo, sem avaliar' : `Passo ${current + 1} de ${targets.length}`}
      </AppText>
      <View style={{ padding: 16, gap: 12, backgroundColor: colors.surface, borderRadius: radius.control }}>
        <AppText variant="label" color="textMuted">
          {pulse !== null && pulse < 0 ? 'Prepare a posição' : 'Toque agora'}
        </AppText>
        <AppText variant="display" color="chord">
          {target.label}
        </AppText>
        {target.lyric ? <AppText variant="heading">{target.lyric}</AppText> : null}
        {fingering && (
          <View style={{ alignItems: 'center' }}>
            <PracticeCue signal={current}>
              <ChordDiagram fingering={fingering} leftHanded={left} />
            </PracticeCue>
          </View>
        )}
        {targets[current + 1] && (
          <AppText color="textMuted">
            A seguir · {targets[current + 1].label}
            {targets[current + 1].lyric ? ' · ' + targets[current + 1].lyric : ''}
          </AppText>
        )}
      </View>
      {timing && pulse !== null && (
        <View style={{ padding: 16, gap: 10, backgroundColor: colors.surface, borderRadius: radius.control }}>
          <AppText variant="title" color="chord">
            {pulse < 0 ? `Prepare-se · ${-pulse}` : `${bpm} BPM · Pulso ${pulse + 1}`}
          </AppText>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[0, 1, 2, 3].map((index) => (
              <View
                key={index}
                style={{
                  flex: 1,
                  height: 14,
                  borderRadius: 7,
                  backgroundColor: ((pulse % 4) + 4) % 4 === index ? colors.chord : colors.raised,
                }}
              />
            ))}
          </View>
          <AppText color="textMuted">
            {timing[current].gap} pulsos até a próxima entrada ·{' '}
            {Math.max(0, ((1 - stepProgress) * timing[current].gap * beat) / 1000).toFixed(1)} s
          </AppText>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.raised, overflow: 'hidden' }}>
            <View style={{ height: 8, width: `${stepProgress * 100}%`, backgroundColor: colors.chord }} />
          </View>
          {timing[current].hold !== undefined && (
            <AppText color="textMuted">Sustentar por {timing[current].hold} pulsos</AppText>
          )}
        </View>
      )}
      <AppText accessibilityLiveRegion="polite" color="textMuted">
        {message}
      </AppText>
      {feedback && (
        <View style={{ gap: 4, padding: 12, borderRadius: radius.control, backgroundColor: colors.surface }}>
          <AppText variant="bodyStrong" color={feedback.correct ? 'success' : 'danger'}>
            {feedback.label} · {feedback.correct ? 'Reconhecido' : 'Rever posição'}
          </AppText>
          {feedback.offset !== null && (
            <AppText color="textMuted">
              {Math.abs(Math.round(feedback.offset))} ms {feedback.offset < 0 ? 'adiantado' : 'atrasado'}
            </AppText>
          )}
        </View>
      )}
      {ready && !error && (
        <Button
          label={paused ? 'Continuar' : 'Pausar treino'}
          icon={paused ? 'play' : 'pause'}
          onPress={() => togglePause.current()}
        />
      )}
      {ready && !error && (
        <Button label="Encerrar e ver parcial" variant="secondary" onPress={() => finishEarly.current()} />
      )}
      <Button label="Voltar ao treino" variant="ghost" onPress={onCancel} />
    </View>
  );
}
