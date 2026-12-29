import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { difficulty } from '../../learn/stats';
import {
  Button,
  Chip,
  Disclosure,
  EmptyState,
  ErrorState,
  LoadingView,
  MAX_CONTENT_WIDTH,
  SearchField,
} from '../../../components';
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
  const [key, setKey] = useState('');
  const [basic, setBasic] = useState(false),
    [trained, setTrained] = useState(false),
    [open, setOpen] = useState(false);
  const { songs, repertoires, practice } = useRepositories();
  const stats = useAsyncResource(useCallback(() => practice.latestScores(), [practice]));
  const [text, setText] = useState('');
  const query = useDebouncedValue(text, 150);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const { data, loading, error, reload } = useAsyncResource(
    useCallback(async () => {
      const [list, entries] = await Promise.all([
        songs.list({ text: query }),
        repertoires.listEntries(repertoireId),
      ]);
      return { list, inRepertoire: new Set(entries.map((e) => e.songId)) };
    }, [songs, repertoires, query, repertoireId]),
  );

  const filtered = (data?.list ?? []).filter(
    (s) =>
      (!key || s.currentKey === key) &&
      (!basic || difficulty(s.content) === 'Básica') &&
      (!trained || (stats.data?.get(s.id) ?? 0) >= 85),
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

  if (error) return <ErrorState message={toUserMessage(error)} onRetry={reload} />;
  return (
    <SafeAreaView edges={['bottom']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <View style={styles.inner}>
        <View style={styles.search}>
          <Disclosure
            title="Filtros"
            summary={
              [key, basic && 'Básicas', trained && '85+'].filter(Boolean).join(' · ') ||
              'Tom, dificuldade e desempenho'
            }
            open={open}
            onToggle={() => setOpen(!open)}
          >
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Chip label="Básicas" selected={basic} onPress={() => setBasic(!basic)} />
              {stats.data && (
                <Chip label="Última nota ≥ 85" selected={trained} onPress={() => setTrained(!trained)} />
              )}
            </View>
            <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
              {[...new Set([...(data?.list ?? []).map((s) => s.currentKey), ...(key ? [key] : [])])].map(
                (k) => (
                  <Chip key={k} label={k} selected={key === k} onPress={() => setKey(key === k ? '' : k)} />
                ),
              )}
            </ScrollView>
          </Disclosure>
          <SearchField value={text} onChangeText={setText} placeholder="Buscar na biblioteca" />
        </View>
        {loading && !data ? (
          <LoadingView />
        ) : (
          <FlatList
            data={filtered}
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
