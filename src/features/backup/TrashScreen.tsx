import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, EmptyState, ErrorState, LoadingView, MAX_CONTENT_WIDTH } from '../../components';
import { TRASH_DAYS } from '../../database/constants';
import { useRepositories } from '../../database/useRepositories';
import { useAsyncResource } from '../../hooks/useAsyncResource';
import { formatIsoDate } from '../../services/dates';
import { logError, toUserMessage } from '../../services/errors';
import { spacing, useTheme } from '../../theme';
import type { DeletedItem, TrashActions } from '../../types';

const DAY = 24 * 60 * 60 * 1000;

function daysLeft(item: DeletedItem, now: number): string {
  const days = Math.max(1, Math.ceil((Date.parse(item.deletedAt) + TRASH_DAYS * DAY - now) / DAY));
  return days === 1 ? 'falta 1 dia' : `faltam ${days} dias`;
}

export function TrashScreen() {
  const { colors } = useTheme();
  const { songs, repertoires } = useRepositories();
  const [now] = useState(Date.now);
  const { data, loading, error, reload } = useAsyncResource(
    useCallback(
      async () => ({ songs: await songs.listDeleted(), repertoires: await repertoires.listDeleted() }),
      [songs, repertoires],
    ),
  );

  const run = async (task: () => Promise<void>) => {
    try {
      await task();
    } catch (err) {
      logError('trash', err);
      Alert.alert('Lixeira', toUserMessage(err));
    }
    await reload();
  };

  const confirmPurge = (title: string, message: string, task: () => Promise<void>) =>
    Alert.alert(title, message, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir de vez', style: 'destructive', onPress: () => void run(task) },
    ]);

  if (loading && !data) return <LoadingView />;
  if (error || !data) return <ErrorState message={toUserMessage(error)} onRetry={reload} />;
  if (data.songs.length + data.repertoires.length === 0) {
    return (
      <EmptyState
        icon="trash-outline"
        title="A lixeira está vazia"
        message={`O que você excluir fica aqui por ${TRASH_DAYS} dias.`}
      />
    );
  }

  const renderItem = (item: DeletedItem, detail: string, actions: TrashActions) => (
    <View key={item.id} style={[styles.item, { borderColor: colors.line }]}>
      <AppText variant="bodyStrong">{item.name}</AppText>
      <AppText variant="caption" color="textMuted">
        {[detail, formatIsoDate(item.deletedAt.slice(0, 10)), daysLeft(item, now)].filter(Boolean).join(', ')}
      </AppText>
      <View style={styles.actions}>
        <Button label="Recuperar" variant="primary" onPress={() => run(() => actions.restore(item.id))} />
        <Button
          label="Excluir de vez"
          variant="ghost"
          onPress={() =>
            confirmPurge('Excluir de vez?', `"${item.name}" não poderá ser recuperado.`, () =>
              actions.purge(item.id),
            )
          }
        />
      </View>
    </View>
  );

  const newest = (a: DeletedItem, b: DeletedItem) => b.deletedAt.localeCompare(a.deletedAt);
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {data.songs.length > 0 ? <AppText variant="heading">Cifras</AppText> : null}
      {[...data.songs].sort(newest).map((item) => renderItem(item, item.detail, songs))}
      {data.repertoires.length > 0 ? <AppText variant="heading">Repertórios</AppText> : null}
      {[...data.repertoires]
        .sort(newest)
        .map((item) => renderItem(item, formatIsoDate(item.detail), repertoires))}
      <Button
        label="Esvaziar lixeira"
        icon="trash-outline"
        variant="ghost"
        onPress={() =>
          confirmPurge('Esvaziar lixeira?', 'Nada do que está aqui poderá ser recuperado.', async () => {
            for (const item of data.songs) await songs.purge(item.id);
            for (const item of data.repertoires) await repertoires.purge(item.id);
          })
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingBottom: spacing.xxxl,
  },
  item: { gap: spacing.xs, paddingBottom: spacing.md, borderBottomWidth: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
});
