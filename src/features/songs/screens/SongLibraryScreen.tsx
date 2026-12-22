import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';

import {
  AppText,
  Chip,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingView,
  Screen,
  ScreenHeader,
  SearchField,
  SegmentedControl,
} from '../../../components';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { logError, toUserMessage } from '../../../services/errors';
import { spacing } from '../../../theme';
import type { SongSearchField, SongSummary } from '../../../types';
import { BackupReminder } from '../../backup/components/BackupReminder';
import { UndoDeleteBar } from '../../backup/components/UndoDeleteBar';
import { SongListItem } from '../components/SongListItem';

export function SongLibraryScreen() {
  const router = useRouter();
  const { songs } = useRepositories();
  const [text, setText] = useState('');
  const [field, setField] = useState<SongSearchField>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const query = useDebouncedValue(text, 150);

  const { data, loading, error, reload } = useAsyncResource(
    useCallback(
      () => songs.list({ text: query, field, favoritesOnly }),
      [songs, query, field, favoritesOnly],
    ),
  );

  const openSong = useCallback(
    (song: SongSummary) => router.push({ pathname: '/song/[id]', params: { id: song.id } }),
    [router],
  );

  const toggleFavorite = useCallback(
    async (song: SongSummary) => {
      try {
        await songs.setFavorite(song.id, !song.favorite);
        await reload();
      } catch (err) {
        logError('toggleFavorite', err);
        Alert.alert('Favoritos', toUserMessage(err));
      }
    },
    [songs, reload],
  );

  const renderEmpty = () => {
    if (text.trim())
      return (
        <EmptyState
          icon="search"
          title="Nenhuma cifra encontrada"
          message={
            favoritesOnly
              ? `A busca por “${text}” está limitada às favoritas.`
              : `Nenhuma cifra corresponde a “${text}”.`
          }
          actionLabel="Limpar filtros"
          onAction={() => {
            setText('');
            setField('all');
            setFavoritesOnly(false);
          }}
        />
      );
    if (favoritesOnly)
      return (
        <EmptyState
          icon="star-outline"
          title="Nenhuma favorita ainda"
          message="Toque na estrela de uma música para encontrá-la rápido aqui."
        />
      );
    return (
      <EmptyState
        icon="musical-notes-outline"
        title="Sua biblioteca está vazia"
        message="Crie sua primeira cifra com uma foto, um link ou o texto da música."
        actionLabel="Adicionar cifra"
        onAction={() => router.push('/song/new')}
      />
    );
  };

  return (
    <Screen>
      <View style={styles.header}>
        <ScreenHeader
          title="Cifras"
          actions={
            <>
              <IconButton
                icon="settings-outline"
                onPress={() => router.push('/settings')}
                accessibilityLabel="Ajustes"
              />
              <IconButton
                icon="add"
                variant="primary"
                size={28}
                onPress={() => router.push('/song/new')}
                accessibilityLabel="Nova cifra"
              />
            </>
          }
        />
        <BackupReminder />
        <SearchField value={text} onChangeText={setText} placeholder="Buscar por título ou artista" />
        <View style={styles.filters}>
          <Chip label="Todas" selected={!favoritesOnly} onPress={() => setFavoritesOnly(false)} />
          <Chip
            label="Favoritas"
            icon="star"
            selected={favoritesOnly}
            onPress={() => setFavoritesOnly(true)}
          />
        </View>
        {text ? (
          <SegmentedControl<SongSearchField>
            options={[
              { value: 'all', label: 'Tudo' },
              { value: 'title', label: 'Título' },
              { value: 'artist', label: 'Artista' },
            ]}
            value={field}
            onChange={setField}
          />
        ) : null}
        {data ? (
          <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
            {data.length} {data.length === 1 ? 'cifra' : 'cifras'}
          </AppText>
        ) : null}
      </View>

      <UndoDeleteBar actions={songs} onRestored={reload} />
      {loading && !data ? (
        <LoadingView />
      ) : error && !data ? (
        <ErrorState message={toUserMessage(error)} onRetry={reload} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <SongListItem song={item} onPress={openSong} onToggleFavorite={toggleFavorite} />
          )}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={[styles.list, (data ?? []).length === 0 && styles.emptyList]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  filters: { flexDirection: 'row', gap: spacing.sm },
  list: { paddingBottom: spacing.xxl },
  emptyList: { flexGrow: 1 },
});
