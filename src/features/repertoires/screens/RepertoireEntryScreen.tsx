import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Chip,
  EmptyState,
  KeyPicker,
  ErrorState,
  LoadingView,
  MAX_CONTENT_WIDTH,
  Stepper,
  TextField,
} from '../../../components';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { useDiscardGuard } from '../../../hooks/useDiscardGuard';
import { logError, toUserMessage } from '../../../services/errors';
import { spacing } from '../../../theme';
import type { RepertoireEntry } from '../../../types';
import { clampCapo, displayKey, MAX_CAPO } from '../../chords';
import { MAX_NOTE_LENGTH } from '../repertoireRepository';

/**
 * Key, capo and note for one song inside one repertoire. `null` means "use the
 * library value", so changing the song in the library is still reflected here.
 */
export function RepertoireEntryScreen() {
  const { entryId } = useLocalSearchParams<{ entryId: string }>();
  const { repertoires } = useRepositories();
  const {
    data: entry,
    loading,
    error,
    reload,
  } = useAsyncResource(useCallback(() => repertoires.getEntry(entryId), [repertoires, entryId]));

  if (error) return <ErrorState message={toUserMessage(error)} onRetry={reload} />;
  if (loading && entry === undefined) return <LoadingView />;
  if (!entry) return <EmptyState icon="musical-note-outline" title="Música não encontrada no repertório" />;
  return <EntryEditor key={entry.id} entry={entry} />;
}

function EntryEditor({ entry }: { entry: RepertoireEntry }) {
  const router = useRouter();
  const { repertoires } = useRepositories();
  const [key, setKey] = useState<string | null>(entry.key);
  const [capo, setCapo] = useState<number | null>(entry.capo);
  const [note, setNote] = useState(entry.note);
  const [saving, setSaving] = useState(false);

  const leaving = useRef(false);
  const dirty = key !== entry.key || capo !== entry.capo || note.trim() !== entry.note;
  useDiscardGuard(dirty, () => leaving.current);

  const effectiveCapo = capo ?? entry.song.capo;

  const save = async () => {
    setSaving(true);
    try {
      await repertoires.updateEntryOverrides(entry.id, { key, capo, note });
      leaving.current = true;
      router.back();
    } catch (error) {
      logError('updateEntryOverrides', error);
      Alert.alert('Não foi possível salvar', toUserMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    Alert.alert('Remover música', `Remover "${entry.song.title}" deste repertório?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          try {
            await repertoires.removeEntry(entry.id);
            leaving.current = true;
            router.back();
          } catch (error) {
            logError('removeEntry', error);
            Alert.alert('Não foi possível remover', toUserMessage(error));
          }
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.group}>
        <AppText variant="title">{entry.song.title}</AppText>
        <AppText color="textMuted">
          Na biblioteca: tom {displayKey(entry.song.currentKey, entry.song.originalKey)}
          {entry.song.capo ? `, capo ${entry.song.capo}` : ''}. Tom original:{' '}
          {displayKey(entry.song.originalKey, entry.song.originalKey)}.
        </AppText>
      </View>

      <View style={styles.group}>
        <AppText variant="label">Tom neste repertório</AppText>
        <View style={styles.row}>
          <Chip label="Biblioteca" selected={key === null} onPress={() => setKey(null)} />
          <Chip
            label="Tom específico"
            selected={key !== null}
            onPress={() => setKey(key ?? entry.song.currentKey)}
          />
        </View>
        {key !== null ? <KeyPicker value={key} onChange={setKey} /> : null}
      </View>

      <View style={styles.group}>
        <AppText variant="label">Capo neste repertório</AppText>
        <View style={styles.row}>
          <Chip label="Biblioteca" selected={capo === null} onPress={() => setCapo(null)} />
          <Chip label="Capo específico" selected={capo !== null} onPress={() => setCapo(effectiveCapo)} />
        </View>
        {capo !== null ? (
          <Stepper
            value={capo === 0 ? 'Sem capo' : `Casa ${capo}`}
            onDecrement={() => setCapo(clampCapo(capo - 1))}
            onIncrement={() => setCapo(clampCapo(capo + 1))}
            decrementDisabled={capo <= 0}
            incrementDisabled={capo >= MAX_CAPO}
            decrementLabel="Diminuir capo"
            incrementLabel="Aumentar capo"
          />
        ) : null}
      </View>

      <TextField
        label="Nota para tocar"
        value={note}
        onChangeText={setNote}
        placeholder="Ex.: entrar só com voz"
        hint="Aparece na cifra e no palco. Vai junto quando você compartilha o repertório."
        maxLength={MAX_NOTE_LENGTH}
        multiline
        style={styles.note}
      />

      <AppText variant="caption" color="textMuted">
        Neste repertório · {key ?? entry.song.currentKey} ·{' '}
        {effectiveCapo ? 'Capo ' + effectiveCapo : 'Sem capo'}. A biblioteca não muda.
      </AppText>

      <Button label="Salvar" icon="checkmark" onPress={save} loading={saving} />
      <Button label="Remover do repertório" icon="trash-outline" variant="ghost" onPress={remove} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingBottom: spacing.xxxl,
  },
  group: { gap: spacing.sm },
  note: { minHeight: 80, fontSize: 17 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
