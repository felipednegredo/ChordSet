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
import { radius, spacing, TOUCH_TARGET, useTheme } from '../../../theme';
import type { RepertoireEntry } from '../../../types';
import { collectChords, displayKey } from '../../chords';
import { LearnPanel } from '../../learn/LearnPanel';
import { EntryNote } from '../../repertoires/components/EntryNote';
import { RhythmPanel } from '../../rhythm/components/RhythmPanel';
import { StrumPatternView } from '../../rhythm/components/StrumPatternView';
import { parsePattern } from '../../rhythm/pattern';
import { useSettings } from '../../settings/SettingsProvider';
import { CapoAdvice } from '../components/CapoAdvice';
import { ChordSheetView } from '../components/ChordSheetView';
import { ChordCard, ChordStrip } from '../components/ChordStrip';
import { SectionMap } from '../components/SectionMap';
import { type ToolbarPanel, ViewerToolbar, type ViewOptions } from '../components/ViewerToolbar';
import { useAutoScroll } from '../hooks/useAutoScroll';
import { useDisplayedSheet } from '../hooks/useDisplayedSheet';
import { useSectionTracker } from '../hooks/useSectionTracker';
import { useSongViewer } from '../hooks/useSongViewer';
import { songParts } from '../songMap';

/** Below this height (phone lying down) the controls fold into one strip so the lyrics fit. */
const COMPACT_HEIGHT = 500;

export function SongViewerScreen() {
  useKeepAwake();
  const router = useRouter();
  const { colors } = useTheme();
  const compact = useWindowDimensions().height < COMPACT_HEIGHT;
  const params = useLocalSearchParams<{ id: string; entryId?: string; learn?: string }>();
  const viewer = useSongViewer(params.id, params.entryId || undefined);
  const { settings, updateSettings } = useSettings();

  const scrollRef = useRef<ScrollView>(null);
  const speed = settings.songSpeeds[params.id] ?? settings.autoScrollSpeed;
  const autoScroll = useAutoScroll(scrollRef, speed);
  const { contentRef, current: currentSection, ...tracker } = useSectionTracker(scrollRef);
  const [selectedChord, setSelectedChord] = useState({ chord: '', variation: 0 });
  const [panel, setPanel] = useState<ToolbarPanel>(null);
  const [learning, setLearning] = useState(params.learn === '1');
  const [showChords, setShowChords] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(true);

  const { song } = viewer;
  const soundingKey = displayKey(viewer.soundingKey, song?.originalKey);
  const originalKey = displayKey(song?.originalKey ?? '', song?.originalKey);
  const { simplifyChords, showDegrees } = settings;
  const displayed = useDisplayedSheet(song, {
    soundingKey: viewer.soundingKey,
    capo: viewer.capo,
    simplifyChords,
    showDegrees,
  });
  const transposed = displayed?.transposed ?? null;
  const visibleSheet = displayed?.sheet ?? null;
  const rhythm = song?.rhythm ?? '';
  const strumPattern = useMemo(() => (rhythm ? parsePattern(rhythm) : null), [rhythm]);
  const parts = useMemo(() => (visibleSheet ? songParts(visibleSheet) : []), [visibleSheet]);
  const sheetChords = useMemo(() => (transposed ? collectChords(transposed) : []), [transposed]);
  const viewOptions: ViewOptions = {
    showChords,
    showDiagrams: settings.showDiagrams,
    simplifyChords,
    showDegrees,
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

  const showChord = useCallback((chord: string) => {
    setSelectedChord({ chord, variation: 0 });
    setControlsVisible(true);
    setPanel('chord');
  }, []);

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
            color={song.favorite ? colors.chord : colors.text}
            onPress={viewer.toggleFavorite}
            accessibilityLabel={song.favorite ? 'Remover dos favoritos' : 'Favoritar'}
          />
          <IconButton
            icon="add-circle-outline"
            onPress={() => router.push({ pathname: '/song/add-to-repertoire', params: { songId: song.id } })}
            accessibilityLabel="Adicionar ao repertório"
          />
          <IconButton
            icon="share-social-outline"
            accessibilityLabel="Compartilhar cifras"
            onPress={() => router.push({ pathname: '/song/share', params: { id: song.id } })}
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
  if (viewer.notFound || !song || !transposed || !visibleSheet || !displayed) {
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
  // Key, tempo and the rest are in the bar below.
  const capoInfo = viewer.capo > 0 ? `Capo ${viewer.capo}, formas em ${displayed.shapesKey}` : null;
  const { scrollHandlers } = autoScroll;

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
          songId={song.id}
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
        {...scrollHandlers}
        onScroll={(event) => {
          scrollHandlers.onScroll(event);
          tracker.onScroll(event);
        }}
        onContentSizeChange={(width, height) => {
          scrollHandlers.onContentSizeChange(width, height);
          tracker.measure();
        }}
        onScrollBeginDrag={tracker.followScroll}
      >
        <Pressable
          ref={contentRef}
          onPress={() => setControlsVisible((visible) => !visible)}
          accessible={false}
          style={styles.page}
        >
          <View style={styles.titleBlock}>
            <View style={styles.titleLine}>
              <AppText variant="title" accessibilityRole="header" numberOfLines={2} style={styles.title}>
                {song.title}
              </AppText>
              <AppText color="textMuted" numberOfLines={1} style={styles.artist}>
                {song.artist}
              </AppText>
            </View>
            {capoInfo ? <AppText color="textMuted">{capoInfo}</AppText> : null}
            {entry?.note ? (
              <View style={styles.note}>
                <EntryNote note={entry.note} />
              </View>
            ) : null}
            {strumPattern && !compact ? (
              <View style={styles.rhythm}>
                <AppText variant="caption" color="textMuted">
                  Levada{song.tempo ? `, ${song.tempo} BPM` : ''}
                  {strumPattern.repeats > 1 ? `, ${strumPattern.repeats} vezes` : ''}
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
          <ChordSheetView
            sheet={visibleSheet}
            fontSize={settings.sheetFontSize}
            showChords={showChords}
            chordLabel={displayed.chordLabel}
            onChordPress={showChord}
            sectionRef={tracker.sectionRef}
          />
        </Pressable>
      </ScrollView>

      {!controlsVisible ? (
        <View style={[styles.readingBar, { borderColor: colors.line }]}>
          <Button variant="ghost" label="Mostrar controles" onPress={() => setControlsVisible(true)} />
          {autoScroll.isScrolling ? (
            <Pressable
              onPress={autoScroll.toggle}
              accessibilityRole="button"
              accessibilityLabel="Pausar rolagem"
              style={[styles.pause, { backgroundColor: colors.tape }]}
            >
              <Icon name="pause" size={28} color={colors.onTape} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {controlsVisible ? (
        <View style={styles.bottom}>
          {entry ? (
            <View style={[styles.setlistBar, { borderColor: colors.line }]}>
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
            onStage={() => {
              autoScroll.stop();
              setPanel(null);
              router.push({
                pathname: '/stage/[id]',
                params: { id: song.id, ...(entry && { entryId: entry.id }) },
              });
            }}
            panel={panel}
            onPanelChange={setPanel}
            soundingKey={soundingKey}
            shapesKey={displayed.shapesKey}
            canResetKey={viewer.isKeyOverridden}
            resetKeyLabel={entry ? 'Usar tom da biblioteca' : `Voltar para ${originalKey}`}
            onTranspose={viewer.transpose}
            onResetKey={viewer.resetKey}
            capo={viewer.capo}
            onCapoChange={viewer.changeCapo}
            capoAdvice={
              <CapoAdvice
                sheet={visibleSheet}
                shapesKey={displayed.shapesKey}
                soundingKey={viewer.soundingKey}
                capo={viewer.capo}
                instrument={settings.chordInstrument}
                onChange={viewer.changeCapo}
              />
            }
            fontSize={settings.sheetFontSize}
            onFontSizeChange={(sheetFontSize) => updateSettings({ sheetFontSize })}
            view={viewOptions}
            onViewChange={changeView}
            isScrolling={autoScroll.isScrolling}
            onToggleScroll={() => {
              tracker.followScroll();
              autoScroll.toggle();
            }}
            scrollSpeed={speed}
            onScrollSpeedChange={(autoScrollSpeed) =>
              updateSettings({ songSpeeds: { ...settings.songSpeeds, [params.id]: autoScrollSpeed } })
            }
            hasRhythm={strumPattern !== null}
            chordPanel={
              <View style={styles.chordPanel}>
                <ChordCard
                  chord={selectedChord.chord}
                  instrument={settings.chordInstrument}
                  leftHanded={settings.leftHanded}
                  variation={selectedChord.variation}
                  onNext={(total) =>
                    setSelectedChord(({ chord, variation }) => ({
                      chord,
                      variation: (variation + 1) % total,
                    }))
                  }
                />
                <View style={styles.chordActions}>
                  {compact ? null : (
                    <IconButton
                      icon="close"
                      onPress={() => setPanel(null)}
                      accessibilityLabel="Fechar diagrama"
                    />
                  )}
                  <Button
                    variant="ghost"
                    label="Todas as formas"
                    onPress={() =>
                      router.push({ pathname: '/chords', params: { chord: selectedChord.chord } })
                    }
                  />
                </View>
              </View>
            }
            sectionMap={
              parts.length > 1 ? (
                <SectionMap
                  parts={parts}
                  current={currentSection ?? parts[0].section}
                  onSelect={(section) => {
                    autoScroll.stop();
                    tracker.goTo(section);
                  }}
                />
              ) : null
            }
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
        pressed && { backgroundColor: colors.raised },
        !entry && styles.disabled,
      ]}
    >
      {!isNext ? <Icon name="chevron-back" size={26} color={colors.text} /> : null}
      <View style={[styles.flex, isNext && styles.alignEnd]}>
        {compact ? null : (
          <AppText variant="caption" color="textMuted">
            {isNext ? 'Próxima' : 'Anterior'}
          </AppText>
        )}
        <AppText variant="bodyStrong" numberOfLines={1}>
          {entry?.song.title ?? (isNext ? 'Fim da lista' : 'Início da lista')}
        </AppText>
      </View>
      {isNext ? <Icon name="chevron-forward" size={26} color={colors.text} /> : null}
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
  titleBlock: { marginBottom: spacing.md },
  titleLine: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  title: { flexShrink: 1 },
  artist: { flex: 1, flexShrink: 100, textAlign: 'right' },
  note: { marginTop: spacing.xs },
  diagrams: { marginTop: spacing.md },
  rhythm: { gap: spacing.xs, marginTop: spacing.md, maxWidth: 480 },
  bottom: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  setlistBar: { flexDirection: 'row', borderTopWidth: 1 },
  disabled: { opacity: 0.45 },
  chordPanel: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  chordActions: { alignItems: 'flex-start', justifyContent: 'space-between' },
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
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
