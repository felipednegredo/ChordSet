import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Modal, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  TextField,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing, useTheme } from '../../../theme';
import type { RepertoireSummary } from '../../../types';
import { RepertoireCard } from '../components/RepertoireCard';
import { decodeRepertoire, type SharedRepertoire } from '../sharing';

export function RepertoireListScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [importing, setImporting] = useState(false);
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState<SharedRepertoire | null>(null);
  const [saving, setSaving] = useState(false);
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

  const importCopy = async () => {
    if (!preview || saving) return;
    setSaving(true);
    try {
      const copy = await repertoires.importShared(preview);
      setImporting(false);
      setCode('');
      setPreview(null);
      await reload();
      router.push({ pathname: '/repertoire/[id]', params: { id: copy.id } });
    } catch (err) {
      Alert.alert('Não foi possível importar', toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Modal visible={importing} animationType="slide" onRequestClose={() => !saving && setImporting(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
            <AppText variant="title">Importar repertório</AppText>
            <AppText color="textMuted">Cole a mensagem recebida de outro usuário do ChordSet. Uma cópia será salva no seu aparelho.</AppText>
            <TextField label="Mensagem ou código" multiline value={code} editable={!saving} onChangeText={(value) => { setCode(value); setPreview(null); }} autoCapitalize="none" autoCorrect={false} />
            {preview ? (
              <View style={{ gap: spacing.sm }}>
                <AppText variant="heading">{preview.name}</AppText>
                <AppText>{preview.entries.length} músicas · {preview.date ?? 'Sem data'}</AppText>
                {preview.entries.map((entry, index) => <AppText key={index}>{index + 1}. {entry.song.title}</AppText>)}
                <Button label="Salvar cópia" loading={saving} onPress={() => void importCopy()} />
              </View>
            ) : (
              <Button label="Conferir repertório" disabled={!code.trim()} onPress={() => {
                try { setPreview(decodeRepertoire(code)); } catch { Alert.alert('Código inválido', 'Confira se você copiou toda a mensagem.'); }
              }} />
            )}
            <Button label="Cancelar" variant="ghost" disabled={saving} onPress={() => setImporting(false)} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <View style={styles.header}>
        <ScreenHeader
          eyebrow="ChordSet · Organização"
          title="Repertórios"
          subtitle="Organize suas músicas para ensaios e apresentações."
        />
        <Button label="Importar repertório" icon="download-outline" variant="secondary" onPress={() => { setCode(''); setPreview(null); setImporting(true); }} />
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
