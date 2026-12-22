import { useCallback, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Chip, IconButton, SegmentedControl, Stepper, TextField } from '../../components';
import { radius, spacing, useTheme } from '../../theme';
import type { ChordSheet } from '../chords';
import { useSettings } from '../settings/SettingsProvider';
import {
  chordTargets,
  melodyTargets,
  grade,
  passages,
  readRhythm,
  stringTargets,
  type Take,
} from './exercise';
import { Performance, type Run } from './Performance';

type Mode = 'chords' | 'notes' | 'strings';
function seconds(value: number) {
  return (value / 1000).toFixed(2).replace('.', ',') + ' s';
}
function Summary({
  run,
  takes,
  replay,
  back,
}: {
  run: Run;
  takes: (Take | undefined)[];
  replay: (r: Run) => void;
  back: () => void;
}) {
  const rows = grade(run.targets, takes, run.timing, run.bpm);
  const usable = rows.filter((r) => r.take && r.take.correct !== null);
  const hits = rows.filter((r) => r.take?.correct).length;
  const tolerance = Math.min(150, (60000 / run.bpm) * 0.2);
  const intervals = rows.filter(
    (r) =>
      r.delta !== null &&
      r.take &&
      r.take.correct !== null &&
      rows[rows.indexOf(r) - 1]?.take?.correct != null,
  );
  const accurate = intervals.filter((r) => Math.abs(r.delta!) <= tolerance).length;
  const clarity = takes.flatMap((t) => (t?.clarity != null ? [t.clarity] : []));
  const elapsed = intervals.reduce((s, r) => s + r.gap!, 0);
  const pulses = intervals.reduce((s, r) => s + run.timing![rows.indexOf(r) - 1].gap, 0);
  const pitchScore = usable.length ? Math.round((100 * hits) / usable.length) : null;
  const onTime = usable.filter((r) => r.offset !== null && Math.abs(r.offset) <= tolerance).length;
  const timingScore = run.timing && usable.length ? Math.round((100 * onTime) / usable.length) : null;
  const clearScore = clarity.length ? Math.round(clarity.reduce((a, b) => a + b, 0) / clarity.length) : null;
  const held = rows.filter((r, i) => run.timing?.[i].hold !== undefined && r.take && r.take.correct !== null);
  const holdScore = held.length
    ? Math.round(
        (100 * held.filter((r) => r.holdError !== null && Math.abs(r.holdError) <= tolerance).length) /
          held.length,
      )
    : null;
  const scores = [pitchScore, timingScore, clearScore, holdScore].filter((n): n is number => n !== null);
  const worst = rows.reduce((best, r, i) => {
    const cost = (row: typeof r) =>
      (row.take?.correct === true ? 0 : 10000) + Math.abs(row.delta ?? 0) + Math.abs(row.holdError ?? 0);
    return cost(r) > cost(rows[best]) ? i : best;
  }, 0);
  const first = Math.max(0, worst - 1),
    end = Math.min(rows.length, Math.max(worst + 1, first + 2));
  return (
    <View style={{ gap: 12 }}>
      <AppText variant="title">
        {scores.length
          ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) + ' / 100'
          : 'Sem pontuação'}
      </AppText>
      <AppText>
        {hits} de {usable.length} passos reconhecidos, {rows.length - usable.length} inconclusivos
      </AppText>
      {timingScore !== null && (
        <AppText>
          Entradas no pulso: {onTime} de {usable.length} ({timingScore}%)
        </AppText>
      )}
      {holdScore !== null && <AppText>Sustentação no tempo: {holdScore}%</AppText>}
      {intervals.length > 0 && (
        <AppText>
          {accurate} de {intervals.length} intervalos no tempo · {Math.round((60000 * pulses) / elapsed)} BPM
          (alvo {run.bpm})
        </AppText>
      )}
      {clarity.length > 0 && <AppText>Clareza estimada das notas: {clearScore}% de periodicidade</AppText>}
      <Button label="Repetir trecho" onPress={() => replay(run)} />
      {rows.length > 1 && (
        <Button
          variant="secondary"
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
          {row.gap !== null && (
            <AppText>
              Intervalo {seconds(row.gap)}
              {row.delta !== null
                ? ` · ${seconds(Math.abs(row.delta))} ${row.delta >= 0 ? 'a mais' : 'a menos'}`
                : ''}
            </AppText>
          )}
          {row.offset !== null && (
            <AppText>
              Entrada {seconds(Math.abs(row.offset))} {row.offset >= 0 ? 'após' : 'antes do'} pulso
            </AppText>
          )}
          {row.holdError !== null && (
            <AppText>
              Sustentação {seconds(row.duration!)} · {seconds(Math.abs(row.holdError))}{' '}
              {row.holdError >= 0 ? 'a mais' : 'a menos'}
            </AppText>
          )}
        </View>
      ))}
    </View>
  );
}

export function LearnPanel({
  sheet,
  capo,
  tempo,
  title,
  onClose,
}: {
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
  const [run, setRun] = useState<Run | null>(null),
    [takes, setTakes] = useState<(Take | undefined)[] | null>(null);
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
    setTakes(null);
  }, []);
  const replay = (r: Run) => {
    setTakes(null);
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
          {run ? (
            takes ? (
              <Summary run={run} takes={takes} replay={replay} back={back} />
            ) : (
              <Performance
                run={run}
                a4={settings.a4Reference}
                instrument={settings.chordInstrument}
                left={settings.leftHanded}
                onFinish={setTakes}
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
