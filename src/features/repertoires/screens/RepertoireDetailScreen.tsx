import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingView,
  MAX_CONTENT_WIDTH,
} from '../../../components';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { formatShortDate } from '../../../services/dates';
import { logError, toUserMessage } from '../../../services/errors';
import { spacing, useTheme } from '../../../theme';
import type { RepertoireEntry } from '../../../types';
import { semitonesBetweenKeys } from '../../chords';
import { stepKey } from '../../songs/playback';
import { EntryRow } from '../components/EntryRow';
import { moveItem } from '../reorder';
import { exportRepertoire } from '../sharing';

const EMPTY: RepertoireEntry[] = [];

export function RepertoireDetailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repertoires, songs, practice } = useRepositories();
  const rehearsals = useAsyncResource(useCallback(() => practice.latestScores(), [practice]));
  const [sharing, setSharing] = useState(false);
  const [editing, setEditing] = useState(false);
  /** Entry whose keys are open, one at a time. */
  const [keysOf, setKeysOf] = useState<string | null>(null);

  const { data, loading, error, reload, mutate } = useAsyncResource(
    useCallback(async () => {
      const [repertoire, list] = await Promise.all([repertoires.getById(id), repertoires.listEntries(id)]);
      return { repertoire, entries: list };
    }, [repertoires, id]),
  );

  const entries = data?.entries ?? EMPTY;

  const openEntry = useCallback(
    (entry: RepertoireEntry) =>
      router.push({ pathname: '/song/[id]', params: { id: entry.songId, entryId: entry.id } }),
    [router],
  );

  const openOptions = useCallback(
    (entry: RepertoireEntry) => router.push({ pathname: '/repertoire/entry', params: { entryId: entry.id } }),
    [router],
  );

  const toggleKeys = useCallback(
    (entry: RepertoireEntry) => setKeysOf((current) => (current === entry.id ? null : entry.id)),
    [],
  );

  const changeKey = useCallback(
    async (entry: RepertoireEntry, chosen: string | null) => {
      const from = entry.key ?? entry.song.currentKey;
      const key = chosen && stepKey(from, semitonesBetweenKeys(from, chosen), entry.song.originalKey);
      mutate((current) => ({
        ...current,
        entries: current.entries.map((item) => (item.id === entry.id ? { ...item, key } : item)),
      }));
      try {
        await repertoires.updateEntryOverrides(entry.id, { key });
      } catch (err) {
        logError('changeEntryKey', err);
        Alert.alert('Não foi possível mudar o tom', toUserMessage(err));
        await reload();
      }
    },
    [mutate, reload, repertoires],
  );

  const move = useCallback(
    async (index: number, direction: number) => {
      const next = moveItem(entries, index, index + direction);
      mutate((current) => ({ ...current, entries: next }));
      try {
        await repertoires.reorder(
          id,
          next.map((entry) => entry.id),
        );
      } catch (err) {
        logError('reorder', err);
        Alert.alert('Não foi possível reordenar', toUserMessage(err));
        await reload();
      }
    },
    [entries, id, mutate, reload, repertoires],
  );

  const remove = useCallback(
    (entry: RepertoireEntry) => {
      Alert.alert('Remover música', `Remover "${entry.song.title}" deste repertório?`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            mutate((current) => ({ ...current, entries: current.entries.filter((e) => e.id !== entry.id) }));
            try {
              await repertoires.removeEntry(entry.id);
            } catch (err) {
              logError('removeEntry', err);
              Alert.alert('Não foi possível remover', toUserMessage(err));
            }
            await reload();
          },
        },
      ]);
    },
    [mutate, reload, repertoires],
  );

  const share = useCallback(async () => {
    if (!data?.repertoire) return;
    setSharing(true);
    try {
      const message = await exportRepertoire(data.repertoire, data.entries, songs);
      await Share.share({ message, title: data.repertoire.name });
    } catch (err) {
      Alert.alert('Não foi possível compartilhar', toUserMessage(err));
    } finally {
      setSharing(false);
    }
  }, [data, songs]);

  const headerRight = useCallback(
    () => (
      <View style={styles.headerActions}>
        {entries.length > 0 ? (
          <Button
            label={editing ? 'Concluir' : 'Organizar'}
            variant="ghost"
            onPress={() => setEditing((value) => !value)}
          />
        ) : null}
        {entries.length > 0 ? (
          <IconButton
            icon="share-social-outline"
            onPress={share}
            disabled={sharing}
            accessibilityLabel="Compartilhar cópia"
          />
        ) : null}
        <IconButton
          icon="create-outline"
          onPress={() => router.push({ pathname: '/repertoire/edit', params: { id } })}
          accessibilityLabel="Editar repertório"
        />
      </View>
    ),
    [editing, entries.length, id, router, share, sharing],
  );

  if (loading && !data) return <LoadingView />;
  if (error && !data) return <ErrorState message={toUserMessage(error)} onRetry={reload} />;
  if (!data?.repertoire) {
    return (
      <EmptyState
        icon="list-outline"
        title="Repertório não encontrado"
        actionLabel="Voltar"
        onAction={() => router.back()}
      />
    );
  }

  const { repertoire } = data;
  const addSongs = () =>
    router.push({ pathname: '/repertoire/add-songs', params: { repertoireId: repertoire.id } });

  return (
    <SafeAreaView edges={['bottom']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: '', headerRight }} />
      <FlatList
        style={styles.flex}
        contentContainerStyle={[styles.content, entries.length === 0 && styles.flexGrow]}
        data={entries}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style={styles.header}>
            <AppText variant="display">{repertoire.name}</AppText>
            <AppText color="textMuted">
              {[
                repertoire.date ? formatShortDate(repertoire.date) : null,
                `${entries.length} ${entries.length === 1 ? 'música' : 'músicas'}`,
              ]
                .filter(Boolean)
                .join(', ')}
            </AppText>
            {!!entries.length && rehearsals.data && (
              <AppText variant="caption" color="textMuted">
                {entries.filter((e) => rehearsals.data?.has(e.songId)).length} de {entries.length} músicas já
                praticadas
              </AppText>
            )}
            {entries.length > 0 && !editing ? (
              <View style={styles.play}>
                <Button
                  label="Tocar repertório"
                  icon="play"
                  onPress={() => openEntry(entries[0])}
                  style={styles.flex}
                />
                <Button
                  label="Palco"
                  icon="expand-outline"
                  variant="secondary"
                  onPress={() =>
                    router.push({
                      pathname: '/stage/[id]',
                      params: { id: entries[0].songId, entryId: entries[0].id },
                    })
                  }
                />
              </View>
            ) : null}
            {editing ? (
              <AppText variant="caption" color="textMuted">
                Arraste pela alça ou use as setas. Toque na música para ajustar tom, capo e nota.
              </AppText>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <EntryRow
            entry={item}
            index={index}
            total={entries.length}
            editing={editing}
            choosingKey={item.id === keysOf}
            onToggleKeys={toggleKeys}
            onKeyChange={changeKey}
            onOpen={openEntry}
            onOptions={openOptions}
            onMove={move}
            onRemove={remove}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="musical-notes-outline"
            title="Repertório vazio"
            message="Escolha as músicas da biblioteca na ordem em que vai tocar."
            actionLabel="Adicionar músicas"
            onAction={addSongs}
          />
        }
        ListFooterComponent={
          entries.length > 0 ? (
            <View style={styles.footer}>
              <Button label="Adicionar músicas" icon="add" variant="secondary" onPress={addSongs} />
              <Button
                label="Duplicar repertório"
                icon="copy-outline"
                variant="ghost"
                onPress={() => router.push({ pathname: '/repertoire/new', params: { from: repertoire.id } })}
              />
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexGrow: { flexGrow: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingBottom: spacing.xxxl },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm },
  play: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  footer: { padding: spacing.lg, gap: spacing.sm },
});
