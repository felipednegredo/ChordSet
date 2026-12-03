import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import {
  AppText,
  EmptyState,
  ErrorState,
  Fab,
  LoadingView,
  Screen,
  ScreenHeader,
  SearchField,
} from '../../../components';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { toUserMessage } from '../../../services/errors';
import { normalizeForSearch } from '../../../services/text';
import { spacing } from '../../../theme';
import type { RepertoireSummary } from '../../../types';
import { RepertoireCard } from '../components/RepertoireCard';

export function RepertoireListScreen() {
  const router = useRouter();
  const { repertoires } = useRepositories();
  const { data, loading, error, reload } = useAsyncResource(
    useCallback(() => repertoires.list(), [repertoires]),
  );

  const [search, setSearch] = useState('');
  const query = normalizeForSearch(search);
  const results = query ? data?.filter((item) => normalizeForSearch(item.name).includes(query)) : data;

  const open = useCallback(
    (repertoire: RepertoireSummary) =>
      router.push({ pathname: '/repertoire/[id]', params: { id: repertoire.id } }),
    [router],
  );

  return (
    <Screen>
      <View style={styles.header}>
        <ScreenHeader
          eyebrow="ChordSet · Organização"
          title="Repertórios"
          subtitle="Organize suas músicas para ensaios e apresentações."
        />
        {data?.length || search ? (
          <SearchField value={search} onChangeText={setSearch} placeholder="Buscar repertório por nome" />
        ) : null}
        {results ? (
          <AppText variant="label" color="textMuted">
            {query ? 'Resultados' : 'Suas listas'} · {results.length}{' '}
            {results.length === 1 ? 'repertório' : 'repertórios'}
          </AppText>
        ) : null}
      </View>
      {loading && !data ? (
        <LoadingView />
      ) : error && !data ? (
        <ErrorState message={toUserMessage(error)} onRetry={reload} />
      ) : (
        <FlatList
          data={results ?? []}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <RepertoireCard repertoire={item} onPress={open} />}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={[styles.list, (results ?? []).length === 0 && styles.emptyList]}
          ListEmptyComponent={
            query ? (
              <EmptyState
                icon="search"
                title="Nenhum repertório encontrado"
                message={`Nenhum nome corresponde a “${search}”.`}
                actionLabel="Limpar busca"
                onAction={() => setSearch('')}
              />
            ) : (
              <EmptyState
                icon="list-outline"
                title="Nenhum repertório"
                message="Monte a lista do culto, ensaio ou show e navegue entre as músicas sem sair da cifra."
                actionLabel="Criar repertório"
                onAction={() => router.push('/repertoire/new')}
              />
            )
          }
        />
      )}
      {data?.length ? (
        <Fab icon="add" label="Novo repertório" onPress={() => router.push('/repertoire/new')} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 120 },
  emptyList: { flexGrow: 1 },
  separator: { height: spacing.md },
});
