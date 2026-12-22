import { useKeepAwake } from 'expo-keep-awake';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  LoadingView,
  MAX_CONTENT_WIDTH,
} from '../../../components';
import { toUserMessage } from '../../../services/errors';
import { radius, spacing, useTheme } from '../../../theme';
import type { RepertoireEntry } from '../../../types';
import {
  collectChords,
  displayKey,
  parseChordSheet,
  simplifySheet,
  splitLabelledSections,
  transposeSheet,
} from '../../chords';
import { LearnPanel } from '../../learn/LearnPanel';
import { RhythmPanel } from '../../rhythm/components/RhythmPanel';
import { StrumPatternView } from '../../rhythm/components/StrumPatternView';
import { parsePattern } from '../../rhythm/pattern';
import { useSettings } from '../../settings/SettingsProvider';
import { ChordSheetView } from '../components/ChordSheetView';
import { ChordStrip } from '../components/ChordStrip';
import { type ToolbarPanel, ViewerToolbar, type ViewOptions } from '../components/ViewerToolbar';
import { useAutoScroll } from '../hooks/useAutoScroll';
import { useSongViewer } from '../hooks/useSongViewer';
import { computePlaybackDisplay } from '../playback';

/** Below this height (phone lying down) the controls fold into one strip so the lyrics fit. */
const COMPACT_HEIGHT = 500;

export function SongViewerScreen() {
  useKeepAwake();
  const router = useRouter();
  const { colors } = useTheme();
  const compact = useWindowDimensions().height < COMPACT_HEIGHT;
  const params = useLocalSearchParams<{ id: string; entryId?: string }>();
  const viewer = useSongViewer(params.id, params.entryId || undefined);
  const { settings, updateSettings } = useSettings();

  const scrollRef = useRef<ScrollView>(null);
  const autoScroll = useAutoScroll(scrollRef, settings.autoScrollSpeed);
  const [panel, setPanel] = useState<ToolbarPanel>(null);
  const [learning, setLearning] = useState(false);
  const [showChords, setShowChords] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(true);

  const { song } = viewer;
  const soundingKey = displayKey(viewer.soundingKey, song?.originalKey);
  const originalKey = displayKey(song?.originalKey ?? '', song?.originalKey);
  const { simplifyChords } = settings;
  const sheet = useMemo(() => {
    if (!song) return null;
    const parsed = parseChordSheet(song.content);
    return simplifyChords ? simplifySheet(parsed) : parsed;
  }, [song, simplifyChords]);
  const rhythm = song?.rhythm ?? '';
  const strumPattern = useMemo(() => (rhythm ? parsePattern(rhythm) : null), [rhythm]);
  const display = useMemo(
    () =>
      song
        ? computePlaybackDisplay({
            originalKey: song.originalKey,
            soundingKey: viewer.soundingKey,
            capo: viewer.capo,
          })
        : null,
    [song, viewer.soundingKey, viewer.capo],
  );
  const transposed = useMemo(
    () => (sheet && display ? transposeSheet(sheet, display.semitones, display.spelling) : null),
    [sheet, display],
  );
  const visibleSheet = useMemo(() => (transposed ? splitLabelledSections(transposed) : null), [transposed]);
  const sheetChords = useMemo(() => (transposed ? collectChords(transposed) : []), [transposed]);
  const viewOptions: ViewOptions = {
    showChords,
    showDiagrams: settings.showDiagrams,
    simplifyChords,
    leftHanded: settings.leftHanded,
    chordInstrument: settings.chordInstrument,
  };
  const changeView = useCallback(
    ({ showChords: nextShowChords, ...patch }: Partial<ViewOptions>) => {
      if (nextShowChords !== undefined) setShowChords(nextShowChords);
      if (Object.keys(patch).length > 0) updateSettings(patch);
    },
    [updateSettings],
  );

  const goToEntry = useCallback(
    (entry: RepertoireEntry) => {
      autoScroll.stop();
      router.replace({ pathname: '/song/[id]', params: { id: entry.songId, entryId: entry.id } });
    },
    [autoScroll, router],
  );

  const headerRight = useCallback(
    () =>
      song ? (
        <View style={styles.headerActions}>
          <IconButton
            icon={song.favorite ? 'star' : 'star-outline'}
            color={song.favorite ? colors.accent : colors.text}
            onPress={viewer.toggleFavorite}
            accessibilityLabel={song.favorite ? 'Remover dos favoritos' : 'Favoritar'}
          />
          <IconButton
            icon="add-circle-outline"
            onPress={() => router.push({ pathname: '/song/add-to-repertoire', params: { songId: song.id } })}
            accessibilityLabel="Adicionar ao repertório"
          />
          <IconButton
            icon="create-outline"
            onPress={() => router.push({ pathname: '/song/edit', params: { id: song.id } })}
            accessibilityLabel="Editar cifra"
          />
        </View>
      ) : null,
    [colors, router, song, viewer.toggleFavorite],
  );

  if (viewer.loading) return <LoadingView />;
  if (viewer.error && !song)
    return <ErrorState message={toUserMessage(viewer.error)} onRetry={viewer.reload} />;
  if (viewer.notFound || !song || !transposed || !visibleSheet || !display) {
    return (
      <EmptyState
        icon="document-outline"
        title="Cifra não encontrada"
        message="Ela pode ter sido excluída."
        actionLabel="Voltar"
        onAction={() => router.back()}
      />
    );
  }

  const { navigation, entry } = viewer;
  // Original key, tempo and the rest are one tap away, in the panels below.
  const keyInfo =
    viewer.capo > 0 ? `Capo ${viewer.capo}, formas em ${display.shapesKey}` : `Tom ${soundingKey}`;

  return (
    <SafeAreaView edges={['bottom']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: entry ? `${navigation.index + 1} de ${navigation.entries.length}` : '',
          headerRight,
        }}
      />

      {learning && (
        <LearnPanel
          title={song.title}
          sheet={transposed}
          capo={viewer.capo}
          tempo={song.tempo}
          onClose={() => setLearning(false)}
        />
      )}
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        {...autoScroll.scrollHandlers}
      >
        <Pressable
          onPress={() => setControlsVisible((visible) => !visible)}
          accessible={false}
          style={styles.page}
        >
          <View style={styles.titleBlock}>
            <View style={styles.titleLine}>
              <AppText variant="heading" accessibilityRole="header" numberOfLines={1} style={styles.title}>
                {song.title}
              </AppText>
              <AppText color="textMuted" numberOfLines={1} style={styles.artist}>
                {song.artist}
              </AppText>
              <AppText variant="bodyStrong" color="accent">
                {keyInfo}
              </AppText>
            </View>
            {strumPattern && !compact ? (
              <View style={styles.rhythm}>
                <AppText variant="label" color="textMuted">
                  Levada{song.tempo ? ` · ${song.tempo} BPM` : ''}
                  {strumPattern.repeats > 1 ? ` · ${strumPattern.repeats}x` : ''}
                </AppText>
                <StrumPatternView pattern={strumPattern} />
              </View>
            ) : null}
            {showChords && settings.showDiagrams ? (
              <View style={styles.diagrams}>
                <ChordStrip
                  chords={sheetChords}
                  instrument={settings.chordInstrument}
                  leftHanded={settings.leftHanded}
                />
              </View>
            ) : null}
          </View>
          <ChordSheetView sheet={visibleSheet} fontSize={settings.sheetFontSize} showChords={showChords} />
        </Pressable>
      </ScrollView>

      {!controlsVisible ? (
        <View style={[styles.readingBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Button variant="ghost" label="Mostrar controles" onPress={() => setControlsVisible(true)} />
          {autoScroll.isScrolling ? (
            <Pressable
              onPress={autoScroll.toggle}
              accessibilityRole="button"
              accessibilityLabel="Pausar rolagem"
              style={[styles.pause, { backgroundColor: colors.accent }]}
            >
              <Icon name="pause" size={28} color={colors.onAccent} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {controlsVisible ? (
        <View style={styles.bottom}>
          {entry ? (
            <View
              style={[
                styles.setlistBar,
                compact && styles.compactSetlistBar,
                { borderColor: colors.border, backgroundColor: colors.surface },
              ]}
            >
              <SetlistButton
                direction="previous"
                compact={compact}
                entry={navigation.previous}
                onPress={() => navigation.previous && goToEntry(navigation.previous)}
              />
              <SetlistButton
                direction="next"
                compact={compact}
                entry={navigation.next}
                onPress={() => navigation.next && goToEntry(navigation.next)}
              />
            </View>
          ) : null}
          <ViewerToolbar
            compact={compact}
            onLearn={() => {
              autoScroll.stop();
              setPanel(null);
              setLearning(true);
            }}
            onRead={() => {
              setPanel(null);
              setControlsVisible(false);
            }}
            panel={panel}
            onPanelChange={setPanel}
            soundingKey={soundingKey}
            shapesKey={display.shapesKey}
            canResetKey={viewer.isKeyOverridden}
            resetKeyLabel={entry ? 'Usar tom da biblioteca' : `Voltar para ${originalKey}`}
            onTranspose={viewer.transpose}
            onResetKey={viewer.resetKey}
            capo={viewer.capo}
            onCapoChange={viewer.changeCapo}
            fontSize={settings.sheetFontSize}
            onFontSizeChange={(sheetFontSize) => updateSettings({ sheetFontSize })}
            view={viewOptions}
            onViewChange={changeView}
            isScrolling={autoScroll.isScrolling}
            onToggleScroll={autoScroll.toggle}
            scrollSpeed={settings.autoScrollSpeed}
            onScrollSpeedChange={(autoScrollSpeed) => updateSettings({ autoScrollSpeed })}
            hasRhythm={strumPattern !== null}
            rhythmPanel={
              <RhythmPanel rhythm={song.rhythm} tempo={song.tempo} onChange={viewer.changeRhythm} />
            }
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function SetlistButton({
  direction,
  compact,
  entry,
  onPress,
}: {
  direction: 'previous' | 'next';
  compact: boolean;
  entry: RepertoireEntry | null;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const isNext = direction === 'next';
  return (
    <Pressable
      onPress={onPress}
      disabled={!entry}
      accessibilityRole="button"
      accessibilityLabel={entry ? `${isNext ? 'Próxima' : 'Anterior'}: ${entry.song.title}` : undefined}
      style={({ pressed }) => [
        styles.setlistButton,
        compact && styles.compactSetlistButton,
        isNext && styles.setlistButtonNext,
        { opacity: !entry ? 0.3 : pressed ? 0.6 : 1 },
      ]}
    >
      {!isNext ? <Icon name="chevron-back" size={26} color={colors.accent} /> : null}
      <View style={[styles.flex, isNext && styles.alignEnd]}>
        {compact ? null : (
          <AppText variant="caption" color="textMuted">
            {isNext ? 'Próxima' : 'Anterior'}
          </AppText>
        )}
        <AppText variant="bodyStrong" numberOfLines={1}>
          {entry?.song.title ?? '—'}
        </AppText>
      </View>
      {isNext ? <Icon name="chevron-forward" size={26} color={colors.accent} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  alignEnd: { alignItems: 'flex-end' },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  scrollContent: { paddingBottom: spacing.xxl },
  page: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
  },
  titleBlock: { marginBottom: spacing.xs },
  titleLine: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  title: { flexShrink: 1 },
  artist: { flex: 1, flexShrink: 100 },
  diagrams: { marginTop: spacing.md },
  rhythm: { gap: spacing.xs, marginTop: spacing.md, maxWidth: 480 },
  bottom: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  setlistBar: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  compactSetlistBar: { borderWidth: 0, marginBottom: 0 },
  compactSetlistButton: { minHeight: 40 },
  setlistButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 56,
    paddingHorizontal: spacing.sm,
  },
  setlistButtonNext: { justifyContent: 'flex-end' },
  readingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pause: {
    width: 52,
    height: 52,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
});
