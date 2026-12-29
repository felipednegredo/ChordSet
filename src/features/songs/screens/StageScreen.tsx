import { useKeepAwake } from 'expo-keep-awake';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  EmptyState,
  ErrorState,
  Icon,
  type IconName,
  IconButton,
  LoadingView,
  MAX_CONTENT_WIDTH,
} from '../../../components';
import { toUserMessage } from '../../../services/errors';
import { radius, spacing, StageTheme, useTheme } from '../../../theme';
import type { RepertoireEntry } from '../../../types';
import { displayKey } from '../../chords';
import { EntryNote } from '../../repertoires/components/EntryNote';
import { useSettings } from '../../settings/SettingsProvider';
import { ChordSheetView } from '../components/ChordSheetView';
import { useAutoScroll } from '../hooks/useAutoScroll';
import { useDisplayedSheet } from '../hooks/useDisplayedSheet';
import { usePager } from '../hooks/usePager';
import { useSongViewer } from '../hooks/useSongViewer';

/** Targets for a hand that is busy with the instrument. */
const STAGE_TARGET = 64;

const ignore = () => undefined;

/** The song and nothing else: black screen, large targets and a lock against stray touches. */
export function StageScreen() {
  return (
    <StageTheme>
      <Stage />
    </StageTheme>
  );
}

function Stage() {
  useKeepAwake();
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ id: string; entryId?: string }>();
  const viewer = useSongViewer(params.id, params.entryId || undefined);
  const { settings } = useSettings();
  const [menu, setMenu] = useState(false);
  const [locked, setLocked] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const { isScrolling, toggle, stop, scrollHandlers } = useAutoScroll(
    scrollRef,
    settings.songSpeeds[params.id] ?? settings.autoScrollSpeed,
  );
  const pager = usePager(scrollRef);
  const { song, navigation, entry } = viewer;
  const displayed = useDisplayedSheet(song, {
    soundingKey: viewer.soundingKey,
    capo: viewer.capo,
    simplifyChords: settings.simplifyChords,
    showDegrees: settings.showDegrees,
  });

  // The back gesture is a stray touch too.
  usePreventRemove(locked, ignore);

  const open = useCallback(
    (next: RepertoireEntry) => {
      stop();
      router.replace({ pathname: '/stage/[id]', params: { id: next.songId, entryId: next.id } });
    },
    [router, stop],
  );

  const screen = <Stack.Screen options={{ headerShown: false, gestureEnabled: !locked }} />;
  if (viewer.loading) {
    return (
      <>
        {screen}
        <LoadingView />
      </>
    );
  }
  if (!song || !displayed) {
    return (
      <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
        {screen}
        {viewer.error ? (
          <ErrorState message={toUserMessage(viewer.error)} onRetry={viewer.reload} />
        ) : (
          <EmptyState
            icon="document-outline"
            title="Cifra não encontrada"
            message="Ela pode ter sido excluída."
            actionLabel="Voltar"
            onAction={() => router.back()}
          />
        )}
      </SafeAreaView>
    );
  }

  const { previous, next } = navigation;
  const key = displayKey(viewer.soundingKey, song.originalKey);

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
      {screen}
      <StatusBar hidden />
      <View style={styles.top}>
        <View style={styles.flex}>
          <AppText variant="title" accessibilityRole="header" numberOfLines={1}>
            {song.title}
          </AppText>
          <AppText color="textMuted" numberOfLines={1}>
            {[
              entry ? `${navigation.index + 1} de ${navigation.entries.length}` : null,
              `tom ${key}`,
              viewer.capo ? `capo ${viewer.capo}` : null,
            ]
              .filter(Boolean)
              .join(', ')}
          </AppText>
        </View>
        {locked ? null : (
          <>
            <IconButton
              icon="lock-open-outline"
              onPress={() => {
                setMenu(false);
                setLocked(true);
              }}
              accessibilityLabel="Travar a tela"
            />
            <IconButton icon="close" onPress={() => router.back()} accessibilityLabel="Sair do modo palco" />
          </>
        )}
      </View>

      {entry && !locked && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: menu }}
          onPress={() => {
            stop();
            setMenu(!menu);
          }}
          style={{
            paddingHorizontal: 16,
            minHeight: 48,
            justifyContent: 'center',
            backgroundColor: colors.surface,
          }}
        >
          <AppText variant="label" numberOfLines={2}>
            {menu
              ? 'Fechar lista'
              : next
                ? `A seguir · ${next.song.title} · ${next.key ?? next.song.currentKey} · capo ${next.capo ?? next.song.capo}`
                : 'Fim · Escolher música'}{' '}
            ▾
          </AppText>
        </Pressable>
      )}
      {menu && !locked && (
        <ScrollView style={styles.flex}>
          {navigation.entries.map((item, i) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => (item.id === entry?.id ? setMenu(false) : open(item))}
              style={{ minHeight: 60, padding: 16 }}
            >
              <AppText color={item.id === entry?.id ? 'chord' : 'text'}>
                {i + 1}. {item.song.title}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <ScrollView
        ref={scrollRef}
        style={[styles.flex, menu && { display: 'none' }]}
        contentContainerStyle={styles.sheet}
        scrollEnabled={!locked}
        scrollEventThrottle={scrollHandlers.scrollEventThrottle}
        onScroll={(event) => {
          scrollHandlers.onScroll(event);
          pager.onScroll(event);
        }}
        onLayout={(event) => {
          scrollHandlers.onLayout(event);
          pager.onLayout(event);
        }}
        onContentSizeChange={(width, height) => {
          scrollHandlers.onContentSizeChange(width, height);
          pager.onContentSizeChange(width, height);
        }}
      >
        <View pointerEvents="none">
          {entry?.note ? (
            <View style={styles.note}>
              <EntryNote large note={entry.note} />
            </View>
          ) : null}
          <ChordSheetView
            sheet={displayed.sheet}
            fontSize={settings.sheetFontSize}
            showChords
            chordLabel={displayed.chordLabel}
            onChordPress={ignore}
            sectionRef={ignore}
          />
        </View>
      </ScrollView>

      {menu && !locked ? null : locked ? (
        <Pressable
          onLongPress={() => setLocked(false)}
          delayLongPress={600}
          accessibilityRole="button"
          accessibilityLabel="Tela travada"
          accessibilityHint="Toque e segure para destravar"
          accessibilityActions={[{ name: 'activate', label: 'Destravar' }]}
          onAccessibilityAction={() => setLocked(false)}
          style={[styles.lock, { borderColor: colors.line }]}
        >
          <Icon name="lock-closed" size={22} color={colors.textMuted} />
          <AppText color="textMuted">Segure para destravar</AppText>
        </Pressable>
      ) : (
        <View style={styles.bar}>
          <StageButton
            icon={pager.atStart ? 'play-skip-back' : 'chevron-up'}
            label={pager.atStart ? (previous?.song.title ?? 'Início') : 'Voltar'}
            accessibilityLabel={
              pager.atStart ? `Música anterior: ${previous?.song.title ?? 'nenhuma'}` : 'Voltar uma página'
            }
            disabled={pager.atStart && !previous}
            onPress={() => {
              if (pager.atStart && previous) open(previous);
              else pager.turn(-1);
            }}
          />
          <StageButton
            icon={isScrolling ? 'pause' : 'play'}
            label={isScrolling ? 'Pausar' : 'Rolar'}
            disabled={pager.atEnd && !isScrolling}
            onPress={toggle}
          />
          <StageButton
            primary
            icon={pager.atEnd ? 'play-skip-forward' : 'chevron-down'}
            label={pager.atEnd ? (next?.song.title ?? 'Fim') : 'Avançar'}
            accessibilityLabel={
              pager.atEnd ? `Próxima música: ${next?.song.title ?? 'nenhuma'}` : 'Avançar uma página'
            }
            disabled={pager.atEnd && !next}
            onPress={() => {
              if (pager.atEnd && next) open(next);
              else {
                stop();
                pager.turn(1);
              }
            }}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

function StageButton({
  icon,
  label,
  accessibilityLabel = label,
  primary = false,
  disabled,
  onPress,
}: {
  icon: IconName;
  label: string;
  accessibilityLabel?: string;
  primary?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const color = primary ? colors.onTape : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        primary
          ? [styles.wide, { backgroundColor: colors.tape }]
          : { borderWidth: 1, borderColor: colors.control },
        { opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}
    >
      <Icon name={icon} size={24} color={color} />
      <AppText variant="label" numberOfLines={1} style={{ color }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.xl,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
  },
  sheet: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  note: { paddingBottom: spacing.md },
  bar: { flexDirection: 'row', gap: spacing.sm, padding: spacing.sm },
  button: {
    flex: 1,
    minHeight: STAGE_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    paddingHorizontal: spacing.sm,
    gap: 2,
  },
  wide: { flex: 1.8 },
  lock: {
    minHeight: STAGE_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
  },
});
