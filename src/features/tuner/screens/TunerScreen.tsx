import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { type PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText, Disclosure, Button, Chip, Screen, ScreenHeader } from '../../../components';
import { fonts, spacing, useTheme } from '../../../theme';
import type { AppSettings } from '../../settings/settings';
import { useSettings } from '../../settings/SettingsProvider';
import { TunerGauge } from '../components/TunerGauge';
import { StringSelector } from '../components/StringSelector';
import { frequencyToNote, tuningStatus } from '../frequency';
import {
  DEFAULT_TUNING,
  getInstrument,
  getTuning,
  INSTRUMENTS,
  type StringMode,
  stringReading,
} from '../instruments';
import { useTuner } from '../useTuner';

type TunerMode = 'chromatic' | 'instrument';

/** Chromatic mode listens to everything from a low bass B to the top of a cavaquinho. */
const CHROMATIC_RANGE = { minFrequency: 27, maxFrequency: 1400 };

/** Below this the note shrinks, so the start button shows without scrolling. */
const SHORT_SCREEN = 720;

export function TunerScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const short = useWindowDimensions().height < SHORT_SCREEN;
  const { settings, updateSettings } = useSettings();
  const a4 = settings.a4Reference;
  const [options, setOptions] = useState(false);
  const [mode, setMode] = useState<TunerMode>('instrument');
  const [stringMode, setStringMode] = useState<StringMode>('auto');
  const instrument = getInstrument(settings.tunerInstrument);
  const tuning = getTuning(instrument, settings.tunerTuning);
  const tuner = useTuner(mode === 'chromatic' ? CHROMATIC_RANGE : instrument);
  const { stop } = tuner;

  // A fixed string from another tuning makes no sense: go back to automatic.
  const changeTuning = useCallback(
    (patch: Partial<Pick<AppSettings, 'tunerInstrument' | 'tunerTuning'>>) => {
      setStringMode('auto');
      updateSettings(patch);
    },
    [updateSettings],
  );

  // Release the microphone when leaving the tab.
  useFocusEffect(useCallback(() => () => stop(), [stop]));

  const reading = useMemo(() => {
    if (tuner.frequency === null) return null;
    if (mode === 'chromatic') {
      const note = frequencyToNote(tuner.frequency, a4);
      return note
        ? {
            label: note.name,
            octave: note.octave,
            cents: note.cents,
            target: note.targetFrequency,
            stringId: null,
          }
        : null;
    }
    const string = stringReading(tuner.frequency, tuning.strings, stringMode, a4);
    return string
      ? {
          label: string.string.name,
          octave: string.string.octave,
          cents: string.cents,
          target: string.targetFrequency,
          stringId: string.string.id,
        }
      : null;
  }, [tuner.frequency, mode, tuning, stringMode, a4]);

  const status = reading ? tuningStatus(reading.cents) : null;

  // Short vibration when a note reaches the in-tune zone, like a clip-on tuner's green light.
  const lastTuned = useRef<string | null>(null);
  const tunedKey = status === 'in-tune' && reading ? `${reading.label}${reading.octave}` : null;
  useEffect(() => {
    if (tunedKey && tunedKey !== lastTuned.current && settings.tunerHaptics) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
    if (tunedKey || !reading) lastTuned.current = tunedKey;
  }, [tunedKey, reading, settings.tunerHaptics]);

  const statusColor =
    status === 'in-tune'
      ? colors.success
      : status === 'flat'
        ? colors.flat
        : status === 'sharp'
          ? colors.sharp
          : colors.text;
  const statusText =
    status === 'in-tune'
      ? 'Afinado'
      : status === 'flat'
        ? 'Baixa. Aperte a corda'
        : status === 'sharp'
          ? 'Alta. Solte a corda'
          : tuner.isListening
            ? 'Toque uma nota'
            : 'Afinador desligado';

  return (
    <Screen>
      <ScrollView contentContainerStyle={[styles.content, short && styles.shortContent]}>
        <ScreenHeader
          title="Afinador"
          actions={
            <Button
              label={`A4 = ${a4} Hz`}
              variant="ghost"
              onPress={() => router.push('/settings')}
              style={styles.reference}
            />
          }
        />

        <Disclosure
          title={mode === 'chromatic' ? 'Cromático' : instrument.name}
          summary={mode === 'chromatic' ? 'Qualquer nota' : tuning.name}
          open={options}
          onToggle={() => setOptions(!options)}
        >
          <View style={styles.pickers}>
            <ChipRow>
              {INSTRUMENTS.map((item) => (
                <Chip
                  key={item.id}
                  label={item.name}
                  selected={mode === 'instrument' && item.id === instrument.id}
                  onPress={() => {
                    setMode('instrument');
                    if (item.id !== instrument.id)
                      changeTuning({ tunerInstrument: item.id, tunerTuning: DEFAULT_TUNING });
                  }}
                />
              ))}
              <Chip
                label="Cromático"
                selected={mode === 'chromatic'}
                onPress={() => setMode('chromatic')}
                accessibilityLabel="Cromático, qualquer nota"
              />
            </ChipRow>
            {mode === 'instrument' && instrument.tunings.length > 1 ? (
              <ChipRow>
                {instrument.tunings.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.name}
                    selected={item.id === tuning.id}
                    onPress={() => changeTuning({ tunerTuning: item.id })}
                    accessibilityLabel={`Afinação ${item.name}`}
                  />
                ))}
              </ChipRow>
            ) : null}
          </View>
        </Disclosure>

        <View style={styles.display}>
          <View style={styles.noteRow}>
            <AppText
              style={[
                styles.note,
                short && styles.shortNote,
                { color: reading ? statusColor : colors.control },
              ]}
            >
              {reading?.label ?? '–'}
            </AppText>
            {reading ? (
              <AppText variant="title" color="textMuted" style={styles.octave}>
                {reading.octave}
              </AppText>
            ) : null}
          </View>
          <AppText
            variant="title"
            align="center"
            accessibilityLiveRegion="polite"
            style={{ color: statusColor }}
          >
            {statusText}
          </AppText>
          <AppText color="textMuted" align="center" style={styles.tabular}>
            {reading && tuner.frequency
              ? `${reading.cents > 0 ? '+' : ''}${Math.round(reading.cents)} cents, ${tuner.frequency.toFixed(1)} de ${reading.target.toFixed(1)} Hz`
              : tuner.isListening
                ? 'Uma corda de cada vez'
                : 'O som não é gravado nem enviado'}
          </AppText>
        </View>
        <TunerGauge cents={reading?.cents ?? null} status={status} />
        <LevelBar level={tuner.level} active={tuner.isListening} />

        {tuner.status === 'denied' ? (
          <View style={styles.notice}>
            <AppText color="danger" align="center">
              Permissão do microfone negada. Libere o acesso nas configurações do Android.
            </AppText>
            <Button label="Abrir configurações" variant="secondary" onPress={() => Linking.openSettings()} />
          </View>
        ) : null}
        {tuner.status === 'error' && tuner.error ? (
          <AppText color="danger" align="center">
            {tuner.error}
          </AppText>
        ) : null}

        <Button
          label={tuner.isListening ? 'Parar' : 'Iniciar afinador'}
          icon={tuner.isListening ? 'stop' : 'mic'}
          variant={tuner.isListening ? 'secondary' : 'primary'}
          loading={tuner.status === 'starting'}
          onPress={tuner.isListening ? tuner.stop : tuner.start}
        />

        {mode === 'instrument' ? (
          <StringSelector
            strings={tuning.strings}
            mode={stringMode}
            onModeChange={setStringMode}
            activeString={reading?.stringId ?? null}
            inTune={status === 'in-tune'}
          />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

/** Choices that scroll sideways up to the edge of the screen. */
function ChipRow({ children }: PropsWithChildren) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={styles.chips}
    >
      {children}
    </ScrollView>
  );
}

function LevelBar({ level, active }: { level: number; active: boolean }) {
  const { colors } = useTheme();
  // RMS of a guitar note is usually < 0.3; scale so normal playing fills most of the bar.
  const width = active ? Math.min(100, Math.sqrt(level) * 180) : 0;
  return (
    <View style={[styles.level, { backgroundColor: colors.raised }]} accessibilityLabel="Nível do microfone">
      <View style={[styles.levelFill, { width: `${width}%`, backgroundColor: colors.control }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingTop: spacing.md, gap: spacing.lg, paddingBottom: spacing.xxl },
  shortContent: { gap: spacing.md },
  reference: { paddingHorizontal: spacing.sm },
  display: { alignItems: 'center', gap: spacing.xxs },
  noteRow: { flexDirection: 'row', alignItems: 'flex-end' },
  note: { fontFamily: fonts.condensed, fontSize: 132, lineHeight: 140 },
  shortNote: { fontSize: 72, lineHeight: 78 },
  octave: { marginBottom: 22, marginLeft: spacing.xs },
  tabular: { fontVariant: ['tabular-nums'] },
  level: { height: 6, overflow: 'hidden' },
  levelFill: { height: '100%' },
  notice: { gap: spacing.md, alignItems: 'center' },
  pickers: { gap: spacing.sm },
  bleed: { marginHorizontal: -spacing.lg },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg },
});
