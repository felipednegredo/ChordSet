import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Modal, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  TextField,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingView,
  Screen,
  ScreenHeader,
  SearchField,
} from '../../../components';
import { toIsoDate, formatShortDate } from '../../../services/dates';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { toUserMessage } from '../../../services/errors';
import { normalizeForSearch } from '../../../services/text';
import { spacing, useTheme } from '../../../theme';
import { UndoDeleteBar } from '../../backup/components/UndoDeleteBar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSharedText } from '../../songs/sharedText';
import { parseSharedRepertoire } from '../sharing';
import type { RepertoireSummary } from '../../../types';
import { RepertoireRow } from '../components/RepertoireRow';

export function RepertoireListScreen() {
  const router = useRouter();
  const { repertoires } = useRepositories();
  const { colors } = useTheme();
  const { shared } = useLocalSearchParams<{ shared?: string }>();
  const [handledId, setHandledId] = useState<string>();
  const [importOpen, setImportOpen] = useState(false);
  const [sharedText, setSharedText] = useState('');
  // A repertoire that arrived through the share menu opens the import with its text.
  if (shared && shared !== handledId) {
    setHandledId(shared);
    setSharedText(getSharedText(shared)?.text ?? '');
    setImportOpen(true);
  }
  const [importing, setImporting] = useState(false);
  const { data, loading, error, reload } = useAsyncResource(
    useCallback(() => repertoires.list(), [repertoires]),
  );

  const [search, setSearch] = useState('');
  const query = normalizeForSearch(search);
  const results = query ? data?.filter((item) => normalizeForSearch(item.name).includes(query)) : data;

  const today = toIsoDate(new Date());
  const next = results
    ?.filter((r) => r.date && r.date >= today)
    .sort((a, b) => a.date!.localeCompare(b.date!))[0];
  const open = useCallback(
    (repertoire: RepertoireSummary) =>
      router.push({ pathname: '/repertoire/[id]', params: { id: repertoire.id } }),
    [router],
  );

  const receive = async () => {
    setImporting(true);
    try {
      const payload = parseSharedRepertoire(sharedText);
      const item = await repertoires.importShared(payload);
      setSharedText('');
      setImportOpen(false);
      await reload();
      router.push({ pathname: '/repertoire/[id]', params: { id: item.id } });
    } catch (error) {
      Alert.alert('Não foi possível importar', toUserMessage(error));
    } finally {
      setImporting(false);
    }
  };

  return (
    <Screen>
      <Modal
        visible={importOpen}
        animationType="slide"
        onRequestClose={() => !importing && setImportOpen(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <ScrollView
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
            keyboardShouldPersistTaps="handled"
          >
            <AppText variant="title">Receber repertório</AppText>
            <AppText color="textMuted">
              Copie a mensagem compartilhada pelo ChordSet e cole abaixo. Uma nova lista será criada com suas
              cifras, sem alterar as existentes.
            </AppText>
            <TextField
              label="Mensagem do ChordSet"
              value={sharedText}
              onChangeText={setSharedText}
              multiline
              autoCapitalize="none"
              editable={!importing}
            />
            <Button
              label="Importar cópia"
              icon="download-outline"
              onPress={receive}
              disabled={!sharedText.trim()}
              loading={importing}
            />
            <Button
              label="Cancelar"
              variant="ghost"
              onPress={() => setImportOpen(false)}
              disabled={importing}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <View style={styles.header}>
        <ScreenHeader
          title="Repertórios"
          summary={
            results ? `${results.length} ${results.length === 1 ? 'repertório' : 'repertórios'}` : undefined
          }
          actions={
            <>
              <IconButton
                icon="download-outline"
                onPress={() => setImportOpen(true)}
                accessibilityLabel="Receber repertório"
              />
              <IconButton
                icon="add"
                variant="primary"
                size={28}
                onPress={() => router.push('/repertoire/new')}
                accessibilityLabel="Novo repertório"
              />
            </>
          }
        />
        {data?.length || search ? (
          <SearchField value={search} onChangeText={setSearch} placeholder="Buscar repertório por nome" />
        ) : null}
        {!search && next && (
          <Button
            label={`Próximo · ${formatShortDate(next.date)} · ${next.name}`}
            variant="ghost"
            onPress={() => open(next)}
          />
        )}
      </View>
      <UndoDeleteBar actions={repertoires} onRestored={reload} />
      {loading && !data ? (
        <LoadingView />
      ) : error && !data ? (
        <ErrorState message={toUserMessage(error)} onRetry={reload} />
      ) : (
        <FlatList
          data={results ?? []}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <RepertoireRow repertoire={item} onPress={open} />}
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  list: { paddingBottom: spacing.xxl },
  emptyList: { flexGrow: 1 },
});
