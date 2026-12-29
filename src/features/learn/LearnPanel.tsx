import { PracticeCue } from './PracticeCue';
import { useEffect, useCallback, useMemo, useRef, useState } from 'react';
import { AppState, Modal, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppText,
  Disclosure,
  Button,
  SwitchRow,
  Chip,
  IconButton,
  SegmentedControl,
  Stepper,
  TextField,
} from '../../components';
import { radius, spacing, useTheme } from '../../theme';
import type { ChordSheet } from '../chords';
import { useSettings } from '../settings/SettingsProvider';
import { chordTargets, melodyTargets, passages, readRhythm, stringTargets, type Take } from './exercise';
import { Performance } from './Performance';
import { evaluate, type Run } from './progress';
import { useRepositories } from '../../database/useRepositories';
import { useAsyncResource } from '../../hooks/useAsyncResource';
import { toIsoDate } from '../../services/dates';
import { points } from './stats';
import { ProgressCard } from './ProgressCard';

type Mode = 'chords' | 'notes' | 'strings';
function seconds(value: number) {
  return (value / 1000).toFixed(2).replace('.', ',') + ' s';
}
function Summary({
  historyOpen,
  run,
  result,
  replay,
  back,
  auto,
  round,
  advance,
}: {
  historyOpen: boolean;
  run: Run;
  result: ReturnType<typeof evaluate>;
  replay: (r: Run) => void;
  back: () => void;
  auto: boolean;
  round: number;
  advance: () => void;
}) {
  const {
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
    advice,
    focus,
    nextBpm,
  } = result;
  const [details, setDetails] = useState(false);
  const { colors } = useTheme();
  const [remaining, setRemaining] = useState(auto ? 6 : null);
  useEffect(() => {
    if (remaining === null || historyOpen) return;
    const timer = setTimeout(() => {
      if (AppState.currentState !== 'active') setRemaining(null);
      else if (remaining === 1) advance();
      else setRemaining(remaining - 1);
    }, 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setRemaining(null);
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [remaining, advance, historyOpen]);
  return (
    <View style={{ gap: 12 }}>
      <AppText variant="title">
        {score === null ? 'Sem pontuação' : score + ' / 100'}
        {run.timing ? ' · ' + run.bpm + ' BPM' : ''}
      </AppText>
      <AppText variant="bodyStrong">{advice}</AppText>
      {remaining !== null && (
        <Button
          label={`Pausar série · ${remaining}s${run.timing ? ' · ' + nextBpm + ' BPM' : ''}`}
          onPress={() => setRemaining(null)}
        />
      )}
      {auto && remaining === null && <Button label={`Iniciar rodada ${round + 1}`} onPress={advance} />}
      <AppText>
        {hits} acertos em {usable.length} entradas avaliadas · {rows.length - usable.length} sem avaliação
      </AppText>
      {(
        [
          ['Precisão', usable.length ? Math.round((hits * 100) / usable.length) : null],
          ['Pulso', timingScore],
          ['Sustentação', holdScore],
          ['Clareza', clearScore],
        ] as const
      ).map(([name, value]) =>
        value === null ? null : (
          <View key={name} style={{ gap: 6 }}>
            <AppText variant="label">
              {name} · {value}%
            </AppText>
            <View style={{ height: 7, backgroundColor: colors.raised, borderRadius: 5, overflow: 'hidden' }}>
              <View
                style={{
                  width: `${value}%`,
                  height: 7,
                  backgroundColor: value >= 85 ? colors.success : colors.bridge,
                }}
              />
            </View>
          </View>
        ),
      )}
      <Button
        variant={auto || focus || nextBpm > run.bpm ? 'secondary' : 'primary'}
        label="Repetir trecho"
        onPress={() => replay(run)}
      />
      {reliable && !focus && remaining === null && nextBpm > run.bpm && !auto && (
        <Button label={`Tocar a ${nextBpm} BPM`} onPress={() => replay({ ...run, bpm: nextBpm })} />
      )}
      {focus && rows.length > 1 && (
        <Button
          variant={auto ? 'secondary' : 'primary'}
          label={`Treinar ${rows[first].target.label} → ${rows[end - 1].target.label}`}
          onPress={() =>
            replay({
              ...run,
              targets: run.targets.slice(first, end),
              timing: run.timing?.slice(first, end) ?? null,
            })
          }
        />
      )}
      <Button variant="ghost" label="Escolher outro treino" onPress={back} />
      <Disclosure
        title="Detalhes por entrada"
        open={details}
        onToggle={() => {
          setDetails(!details);
          setRemaining(null);
        }}
      >
        {timingScore !== null && (
          <AppText>
            Entradas no pulso: {onTime} de {usable.length} ({timingScore}%)
          </AppText>
        )}
        {holdScore !== null && <AppText>Sustentação no tempo: {holdScore}%</AppText>}
        {elapsed > 0 && (
          <AppText>
            {accurate} de {intervals.length} intervalos no tempo · {Math.round((60000 * pulses) / elapsed)}{' '}
            BPM (alvo {run.bpm})
          </AppText>
        )}
        {clearScore !== null && <AppText>Clareza estimada das notas: {clearScore}% de periodicidade</AppText>}
        {rows.map((row, i) => (
          <View key={i} style={{ gap: 3 }}>
            <AppText variant="bodyStrong">
              {i + 1}. {row.target.label} ·{' '}
              {row.take
                ? row.take.correct === null
                  ? 'Som inconclusivo'
                  : row.take.correct
                    ? 'Acertou'
                    : 'Rever posição'
                : 'Sem entrada'}
            </AppText>
            {row.take?.correct != null && rows[i - 1]?.take?.correct != null && row.gap !== null && (
              <AppText>
                Intervalo {seconds(row.gap)}
                {row.delta !== null
                  ? ` · ${seconds(Math.abs(row.delta))} ${row.delta >= 0 ? 'a mais' : 'a menos'}`
                  : ''}
              </AppText>
            )}
            {row.take?.correct != null && row.offset !== null && (
              <AppText>
                Entrada {seconds(Math.abs(row.offset))} {row.offset >= 0 ? 'após' : 'antes do'} pulso
              </AppText>
            )}
            {row.take?.correct != null && row.holdError !== null && (
              <AppText>
                Sustentação {seconds(row.duration!)} · {seconds(Math.abs(row.holdError))}{' '}
                {row.holdError >= 0 ? 'a mais' : 'a menos'}
              </AppText>
            )}
          </View>
        ))}
      </Disclosure>
    </View>
  );
}

export function LearnPanel({
  songId,
  sheet,
  capo,
  tempo,
  title,
  onClose,
}: {
  songId: string;
  sheet: ChordSheet;
  capo: number;
  tempo: number | null;
  title: string;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const { settings } = useSettings();
  const sections = useMemo(() => passages(sheet), [sheet]);
  const [section, setSection] = useState(0),
    [shape, setShape] = useState(0);
  const [mode, setMode] = useState<Mode>(sections.length ? 'chords' : 'notes');
  const [timed, setTimed] = useState(false);
  const [notes, setNotes] = useState(sheet.metadata.extra.practice_notes ?? 'C4 D4 E4');
  const [bpm, setBpm] = useState(String(tempo ?? sheet.metadata.tempo ?? 80));
  const [pattern, setPattern] = useState(sheet.metadata.extra['practice_beats_1'] ?? '4');
  const [taps, setTaps] = useState<number[]>([]);
  const [marking, setMarking] = useState(false);
  const tempoTaps = useRef<number[]>([]);
  const [help, setHelp] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const { practice } = useRepositories();
  const {
    data: progress,
    reload,
    error,
  } = useAsyncResource(useCallback(() => practice.progress(songId), [practice, songId]));
  const [series, setSeries] = useState(false);
  const [round, setRound] = useState(1);
  const [result, setResult] = useState<ReturnType<typeof evaluate> | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [run, result]);
  const exercise =
    mode === 'notes'
      ? 'Notas'
      : mode === 'strings'
        ? 'Cordas · ' + sections[section]?.chords[shape]
        : 'Acordes · ' + sections[section]?.label;
  const finish = useCallback(
    (takes: (Take | undefined)[], complete: boolean) => {
      if (!run) return;
      const report = evaluate(run, takes);
      setSaved(false);
      setSaveFailed(false);
      setResult(report);
      setCompleted(complete);
      if (!takes.some(Boolean)) return;
      void practice
        .save({
          songId,
          day: toIsoDate(new Date()),
          exercise,
          bpm: run.timing ? run.bpm : null,
          score: report.score,
          hits: report.hits,
          evaluated: report.usable.length,
          total: run.targets.length,
          completed: complete,
          detail:
            mode === 'chords'
              ? report.usable.map((row) => ({
                  chord: row.target.shape,
                  hit: row.take?.correct === true,
                  instrument: settings.chordInstrument,
                }))
              : [],
        })
        .then(() => {
          setSaved(true);
          return reload();
        })
        .catch(() => setSaveFailed(true));
    },
    [run, practice, songId, exercise, reload, mode, settings.chordInstrument],
  );
  const advance = useCallback(() => {
    if (!run || !result) return;
    setRound((n) => n + 1);
    setRun({ ...run, bpm: result.nextBpm });
    setHistoryOpen(false);
    setResult(null);
  }, [run, result]);
  const chords = sections[section]?.chords ?? [];
  const targets =
    mode === 'notes'
      ? melodyTargets(notes)
      : mode === 'strings' && chords.length
        ? stringTargets(chords[shape], settings.chordInstrument, capo)
        : chordTargets(chords, capo, sections[section]?.lyrics);
  const timing = readRhythm(pattern, targets.length);
  const validBpm = Number.isInteger(Number(bpm)) && Number(bpm) >= 30 && Number(bpm) <= 240;
  const tapTempo = () => {
    const now = performance.now();
    const last = tempoTaps.current[tempoTaps.current.length - 1];
    tempoTaps.current =
      last === undefined || now - last > 2000 ? [now] : [...tempoTaps.current.slice(-4), now];
    const values = tempoTaps.current;
    if (values.length >= 2) {
      const estimate = Math.round((60000 * (values.length - 1)) / (now - values[0]));
      setBpm(String(Math.max(30, Math.min(240, estimate))));
    }
  };
  const adjustBpm = (delta: number) =>
    setBpm(String(Math.max(30, Math.min(240, (validBpm ? Number(bpm) : 80) + delta))));
  const back = useCallback(() => {
    setRun(null);
    setHistoryOpen(false);
    setResult(null);
    setRound(1);
  }, []);
  const replay = (r: Run) => {
    setHistoryOpen(false);
    setResult(null);
    setRound(1);
    setRun(r);
  };
  const changeSection = (i: number) => {
    setSection(i);
    setShape(0);
    setPattern(sheet.metadata.extra[`practice_beats_${i + 1}`] ?? '4');
    setMarking(false);
  };
  function tap() {
    const next = [...taps, performance.now()];
    if (next.length === targets.length + 1) {
      setPattern(
        next
          .slice(1)
          .map((t, i) => Math.min(32, Math.max(0.25, ((t - next[i]) * Number(bpm)) / 60000)).toFixed(2))
          .join(' '),
      );
      setMarking(false);
    }
    setTaps(next);
  }
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: spacing.lg,
            gap: spacing.lg,
            width: '100%',
            maxWidth: 620,
            alignSelf: 'center',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <AppText variant="heading" numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>
              Aprender {title}
            </AppText>
            <IconButton icon="close" onPress={onClose} accessibilityLabel="Voltar à cifra" />
          </View>
          {saveFailed && <AppText color="danger">Não foi possível salvar um treino neste aparelho.</AppText>}
          {(!run || result) &&
            (error ? (
              <Button label="Recarregar histórico" onPress={reload} />
            ) : (
              progress && <ProgressCard progress={progress} onToggle={setHistoryOpen} />
            ))}
          {run && series && (
            <AppText variant="label">
              Rodada {round} de 3{run.timing ? ' · ' + run.bpm + ' BPM' : ''}
            </AppText>
          )}
          {run ? (
            result ? (
              <>
                {completed && !!result.usable.length && saved && !saveFailed && (
                  <PracticeCue signal={round}>
                    <AppText variant="label" color="success" accessibilityLiveRegion="polite">
                      +{points(result.hits, result.rows.length)} XP · Rodada concluída
                    </AppText>
                  </PracticeCue>
                )}
                {!completed && (
                  <AppText color="textMuted">
                    Treino parcial. Conclua uma rodada para contar na ofensiva.
                  </AppText>
                )}
                {series && completed && (!result.reliable || round === 3) && (
                  <AppText color="textMuted">
                    {!result.reliable ? 'Série pausada por falta de leituras.' : 'Série concluída!'}
                  </AppText>
                )}
                <Summary
                  historyOpen={historyOpen}
                  run={run}
                  result={result}
                  replay={replay}
                  back={back}
                  round={round}
                  auto={series && completed && result.reliable && round < 3}
                  advance={advance}
                />
              </>
            ) : (
              <Performance
                run={run}
                a4={settings.a4Reference}
                instrument={settings.chordInstrument}
                left={settings.leftHanded}
                onFinish={finish}
                onCancel={back}
              />
            )
          ) : (
            <>
              <AppText variant="title">Escolha seu treino</AppText>
              <Button
                variant="ghost"
                label={help ? 'Fechar guia' : 'Como usar o ChordSet para aprender'}
                onPress={() => setHelp(!help)}
              />
              {help && (
                <View style={{ gap: 8 }}>
                  <AppText variant="bodyStrong">Seu primeiro treino</AppText>
                  <AppText>
                    1. Na cifra, ajuste o tom e o capotraste. Os diagramas do treino usam essas posições.
                  </AppText>
                  <AppText>
                    2. Escolha Cordas para montar o acorde. No diagrama, X é corda abafada e o círculo é corda
                    solta.
                  </AppText>
                  <AppText>
                    3. Em Acordes, pratique no seu ritmo. Depois escolha Com metrônomo e repita a troca
                    indicada no resultado.
                  </AppText>
                </View>
              )}
              {mode !== 'notes' && sections.length > 1 && (
                <Stepper
                  label="Trecho"
                  value={sections[section].label}
                  decrementLabel="Trecho anterior"
                  incrementLabel="Próximo trecho"
                  decrementDisabled={!section}
                  incrementDisabled={section === sections.length - 1}
                  onDecrement={() => changeSection(section - 1)}
                  onIncrement={() => changeSection(section + 1)}
                />
              )}
              <SegmentedControl<Mode>
                options={
                  sections.length
                    ? [
                        { value: 'chords', label: 'Acordes' },
                        { value: 'strings', label: 'Cordas' },
                        { value: 'notes', label: 'Notas' },
                      ]
                    : [{ value: 'notes', label: 'Notas' }]
                }
                value={mode}
                onChange={(v) => {
                  setMode(v);
                  setMarking(false);
                }}
              />
              <AppText>
                {mode === 'strings'
                  ? 'Monte o acorde do diagrama. Toque cada corda indicada separadamente e deixe soar. A clareza estima a estabilidade da nota captada.'
                  : mode === 'notes'
                    ? 'Digite a melodia em notas reais, com oitava. Toque uma nota de cada vez.'
                    : !timed
                      ? 'Toque uma vez cada acorde da sequência, no seu ritmo. O app mostra o diagrama e escuta pelo microfone.'
                      : 'Após a contagem de quatro pulsos, toque cada acorde uma vez seguindo o metrônomo visual.'}
              </AppText>
              {mode === 'strings' && (
                <Stepper
                  label="Acorde"
                  value={chords[shape]}
                  decrementLabel="Acorde anterior"
                  incrementLabel="Próximo acorde"
                  decrementDisabled={!shape}
                  incrementDisabled={shape === chords.length - 1}
                  onDecrement={() => setShape(shape - 1)}
                  onIncrement={() => setShape(shape + 1)}
                />
              )}
              <View
                style={{
                  gap: 8,
                  backgroundColor: colors.surface,
                  padding: spacing.md,
                  borderRadius: radius.control,
                }}
              >
                <AppText variant="label">Sequência do treino</AppText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {targets.slice(0, 32).map((target, index) => (
                    <View
                      key={index}
                      style={{ backgroundColor: colors.raised, paddingHorizontal: 10, paddingVertical: 6 }}
                    >
                      <AppText variant="heading" color="chord">
                        {target.label}
                      </AppText>
                    </View>
                  ))}
                </View>
                {targets.length > 32 && <AppText color="textMuted">+ {targets.length - 32} entradas</AppText>}
                {targets[0]?.lyric && <AppText color="textMuted">{targets[0].lyric}</AppText>}
              </View>
              {mode === 'notes' && (
                <TextField
                  label="Notas da melodia"
                  value={notes}
                  onChangeText={(v) => {
                    setNotes(v);
                    setMarking(false);
                  }}
                  hint="Ex.: C4 D4 E4 G4. Use # ou b para acidentes."
                  error={targets.length ? undefined : 'Use notas de C2 até E6, separadas por espaço.'}
                />
              )}
              <SegmentedControl
                value={timed ? 'timed' : 'free'}
                options={[
                  { value: 'free', label: 'No meu ritmo' },
                  { value: 'timed', label: 'Com metrônomo' },
                ]}
                onChange={(v) => {
                  setTimed(v === 'timed');
                  setMarking(false);
                }}
              />
              {timed && (
                <>
                  <Stepper
                    label="Andamento"
                    value={`${bpm} BPM`}
                    decrementLabel="Diminuir cinco BPM"
                    incrementLabel="Aumentar cinco BPM"
                    decrementDisabled={marking || Number(bpm) <= 30}
                    incrementDisabled={marking || Number(bpm) >= 240}
                    onDecrement={() => adjustBpm(-5)}
                    onIncrement={() => adjustBpm(5)}
                  />
                  <Button
                    label="Bater o andamento"
                    variant="secondary"
                    onPress={tapTempo}
                    disabled={marking}
                  />
                  <TextField
                    label="Andamento (30 a 240 BPM)"
                    value={bpm}
                    onChangeText={setBpm}
                    keyboardType="number-pad"
                    editable={!marking}
                  />
                  {!marking && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {['1', '2', '4', '8'].map((value) => (
                        <Chip
                          key={value}
                          label={value + ' pulsos'}
                          selected={pattern === value}
                          onPress={() => setPattern(value)}
                        />
                      ))}
                    </View>
                  )}
                  <TextField
                    label="Pulsos por entrada"
                    value={pattern}
                    onChangeText={setPattern}
                    editable={!marking}
                    autoCapitalize="none"
                    hint="Use 4 para todos ou um valor por entrada. Ex.: 2/1 significa sustentar por um pulso e descansar por um até a próxima entrada."
                    error={
                      timing
                        ? undefined
                        : 'Informe um valor entre 0,25 e 32 por acorde ou um único valor para todos.'
                    }
                  />
                  {marking ? (
                    <>
                      <Button
                        label={
                          taps.length < targets.length
                            ? `Marcar entrada: ${targets[taps.length].label}`
                            : 'Marcar fim do trecho'
                        }
                        onPress={tap}
                      />
                      <Button label="Cancelar marcação" variant="ghost" onPress={() => setMarking(false)} />
                    </>
                  ) : (
                    <Button
                      label="Marcar os tempos por toque"
                      variant="secondary"
                      disabled={!validBpm || !targets.length}
                      onPress={() => {
                        setTaps([]);
                        setMarking(true);
                      }}
                    />
                  )}
                </>
              )}
              <SwitchRow label="Repetir automaticamente · 3 rodadas" value={series} onChange={setSeries} />
              {series && (
                <AppText variant="caption" color="textMuted">
                  Pausa de 6 segundos entre rodadas.{' '}
                  {timed
                    ? 'O andamento sobe até 5 BPM se todas as entradas forem avaliadas e cada indicador atingir 85%.'
                    : 'Toque no seu ritmo. Ative o metrônomo para progredir em BPM.'}
                </AppText>
              )}
              <Button
                label="Iniciar treino"
                icon="mic-outline"
                disabled={!targets.length || marking || (timed && (!timing || !validBpm))}
                onPress={() =>
                  replay({
                    targets,
                    timing: timed ? timing : null,
                    bpm: validBpm ? Number(bpm) : 80,
                  })
                }
              />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
