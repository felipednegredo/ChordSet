import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, EmptyState, LoadingView, MAX_CONTENT_WIDTH, SearchField } from '../../../components';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { logError, toUserMessage } from '../../../services/errors';
import { spacing, useTheme } from '../../../theme';
import { PickSongRow } from '../components/PickSongRow';

/** Multi-select picker that appends songs to the end of a repertoire, in the order they were tapped. */
export function AddSongsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { repertoireId } = useLocalSearchParams<{ repertoireId: string }>();
  const { songs, repertoires } = useRepositories();
  const [text, setText] = useState('');
  const query = useDebouncedValue(text, 150);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const { data, loading } = useAsyncResource(
    useCallback(async () => {
      const [list, entries] = await Promise.all([
        songs.list({ text: query }),
        repertoires.listEntries(repertoireId),
      ]);
      return { list, inRepertoire: new Set(entries.map((e) => e.songId)) };
    }, [songs, repertoires, query, repertoireId]),
  );

  const toggle = useCallback(
    (songId: string) =>
      setSelected((current) =>
        current.includes(songId) ? current.filter((id) => id !== songId) : [...current, songId],
      ),
    [],
  );

  const save = async () => {
    setSaving(true);
    try {
      await repertoires.addSongs(repertoireId, selected);
      router.back();
    } catch (error) {
      logError('addSongs', error);
      Alert.alert('Não foi possível adicionar', toUserMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <View style={styles.inner}>
        <View style={styles.search}>
          <SearchField value={text} onChangeText={setText} placeholder="Buscar na biblioteca" />
        </View>
        {loading && !data ? (
          <LoadingView />
        ) : (
          <FlatList
            data={data?.list ?? []}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={(data?.list ?? []).length === 0 && styles.flexGrow}
            ListEmptyComponent={<EmptyState icon="search" title="Nenhuma cifra encontrada" />}
            renderItem={({ item }) => (
              <PickSongRow
                song={item}
                order={selected.indexOf(item.id)}
                included={data?.inRepertoire.has(item.id)}
                onToggle={toggle}
              />
            )}
          />
        )}
        <View style={[styles.footer, { borderTopColor: colors.line }]}>
          <Button
            label={
              selected.length === 0
                ? 'Selecione músicas'
                : `Adicionar ${selected.length} ${selected.length === 1 ? 'música' : 'músicas'}`
            }
            icon="add"
            onPress={save}
            disabled={selected.length === 0}
            loading={saving}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexGrow: { flexGrow: 1 },
  inner: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  search: { padding: spacing.lg, paddingBottom: spacing.sm },
  footer: { padding: spacing.lg, borderTopWidth: 1 },
});
