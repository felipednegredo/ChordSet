import {
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioStream,
  type AudioStreamBuffer,
} from 'expo-audio';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { AppText, Button } from '../../components';
import { radius, spacing, useTheme } from '../../theme';
import { getFingerings, type ChordInstrumentId } from '../chords';
import { ChordDiagram } from '../songs/components/ChordDiagram';
import { StreamClock } from '../rhythm/streamClock';
import { decodePcm } from '../tuner/pcm';
import { AttackListener, analyze } from './listener';
import type { Target, Timing, Take } from './exercise';

export interface Run {
  targets: Target[];
  title?: string;
  timing: Timing[] | null;
  bpm: number;
}
interface Props {
  run: Run;
  instrument: ChordInstrumentId;
  left: boolean;
  a4: number;
  onFinish: (takes: (Take | undefined)[]) => void;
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
  const [feedback, setFeedback] = useState<{ label: string; correct: boolean | null; offset: number | null } | null>(null);
  const [message, setMessage] = useState('Preparando o microfone…');
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const clock = useRef(new StreamClock());
  const listener = useRef<AttackListener | null>(null);
  const results = useRef<(Take | undefined)[]>([]);
  const onBuffer = useCallback((b: AudioStreamBuffer) => {
    if (!listener.current) return;
    const samples = decodePcm(b.data, 'float32', b.channels);
    clock.current.addBuffer(samples.length, b.sampleRate, b.timestamp * 1000, performance.now());
    listener.current.push(samples, b.sampleRate);
  }, []);
  const { stream } = useAudioStream({ sampleRate: 48000, channels: 1, encoding: 'float32', onBuffer });
  useEffect(() => {
    let active = true,
      ownsAudio = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let cursor = 0,
      last = -1,
      origin = Infinity;
    const finish = () => {
      if (!active) return;
      clearInterval(timer);
      listener.current?.finish();
      listener.current = null;
      onFinish([...results.current]);
    };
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
            setFeedback({ label: targets[index].label, correct: result.correct, offset: timing ? at - grid.starts[index] : null });
            if (result.correct === null) {
              results.current[index] ??= { at, end: at, ...result };
              setMessage('Som inconclusivo. Aproxime o instrumento e repita.');
              return;
            }
            results.current[index] = { at, end: at, ...result };
            last = index;
            cursor = index + 1;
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
            const at = performance.now() - origin;
            setPulse(Math.floor(at / beat));
            setElapsed(at);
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
  return (
    <View style={{ gap: spacing.md }}>
      <AppText variant="label" color="textMuted">{run.title ?? 'Treino'} · {timing ? bpm + ' BPM' : 'Ritmo livre'}</AppText>
      <AppText variant="label">
        Passo {current + 1} de {targets.length}
      </AppText>
      <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
        <View style={{ height: 6, width: `${((current + 1) / targets.length) * 100}%`, backgroundColor: colors.accent }} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {targets.slice(Math.max(0, current - 1), current + 3).map((item, i) => {
          const index = Math.max(0, current - 1) + i;
          return (
            <View key={index} style={{ flex: 1, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: index === current ? colors.accent : colors.border, backgroundColor: index === current ? colors.accentMuted : colors.surface }}>
              <AppText variant="caption" color="textMuted" align="center">{index < current ? 'Anterior' : index === current ? 'Agora' : 'A seguir'}</AppText>
              <AppText variant="heading" align="center" color={index === current ? 'accent' : 'text'}>{item.label}</AppText>
            </View>
          );
        })}
      </View>
      <View style={{ alignItems: 'center', gap: spacing.sm, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.lg, borderColor: colors.border, borderWidth: 1 }}>
        <AppText variant="display" color="accent" align="center">{target.label}</AppText>
        {fingering && <ChordDiagram fingering={fingering} leftHanded={left} stringGap={23} />}
        <AppText color="textMuted" align="center">{target.midi !== undefined ? 'Toque a nota indicada' : 'Toque o acorde indicado'}</AppText>
      </View>
      {targets.some((item) => !!item.lyrics) && (
        <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface }}>
          <AppText variant="label" color="textMuted">Letra · trecho atual</AppText>
          {targets[current - 1]?.lyrics && <AppText color="textMuted">{targets[current - 1].lyrics}</AppText>}
          <AppText variant="heading" color="accent">{target.lyrics || 'Trecho instrumental'}</AppText>
          {targets[current + 1]?.lyrics && <AppText color="textMuted">{targets[current + 1].lyrics}</AppText>}
        </View>
      )}
      {timing && (
        <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
          <AppText variant="heading" align="center">{pulse === null ? 'Preparando' : pulse < 0 ? `Prepare-se · ${-pulse}` : `Pulso ${pulse + 1} · ${bpm} BPM`}</AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={{ flex: 1, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: pulse !== null && ((pulse % 4) + 4) % 4 === i ? colors.accent : colors.surfaceAlt }}>
                <AppText style={{ color: pulse !== null && ((pulse % 4) + 4) % 4 === i ? colors.onAccent : colors.textMuted }}>{i + 1}</AppText>
              </View>
            ))}
          </View>
          <View style={{ height: 8, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: colors.surfaceAlt }}>
            <View style={{ height: 8, backgroundColor: colors.accent, width: `${Math.max(0, Math.min(100, ((elapsed - grid.starts[current]) / (timing[current].gap * beat)) * 100))}%` }} />
          </View>
          <AppText variant="caption" color="textMuted" align="center">
            {pulse !== null && pulse < 0 ? 'Contagem inicial' : `Próxima troca em ${(Math.max(0, grid.starts[current] + timing[current].gap * beat - elapsed) / 1000).toFixed(1)} s`}
            {timing[current].hold !== undefined ? ` · Sustente ${timing[current].hold} pulsos` : ''}
          </AppText>
        </View>
      )}
      <View style={{ gap: 4, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md }}>
        <AppText variant="label" color="textMuted">Retorno do microfone</AppText>
        <AppText color={feedback?.correct === true ? 'success' : feedback?.correct === false ? 'danger' : 'text'}>{message}</AppText>
        {feedback && <AppText variant="caption" color="textMuted">Última entrada: {feedback.label}{feedback.offset !== null ? ` · ${Math.abs(Math.round(feedback.offset))} ms ${feedback.offset < 0 ? 'adiantado' : 'atrasado'}` : ''}</AppText>}
      </View>
      {ready && !error && (
        <Button
          label="Ver resultado"
          variant="secondary"
          onPress={() => {
            listener.current?.finish();
            onFinish([...results.current]);
          }}
        />
      )}
      <Button label="Voltar ao treino" variant="ghost" onPress={onCancel} />
    </View>
  );
}
