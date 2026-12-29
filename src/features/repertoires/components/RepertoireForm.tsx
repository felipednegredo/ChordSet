import { useCallback, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Chip,
  FormFooter,
  MAX_CONTENT_WIDTH,
  SearchField,
  TextField,
} from '../../../components';
import { useDiscardGuard } from '../../../hooks/useDiscardGuard';
import { formatIsoDate, nextSunday, parseBrazilianDate, toIsoDate } from '../../../services/dates';
import { spacing, useTheme } from '../../../theme';
import type { RepertoireInput, SongSummary } from '../../../types';
import { searchSongs } from '../../songs/songSearch';
import { PickSongRow } from './PickSongRow';

/** The form is one long page: past this, searching is faster than scrolling. */
const MAX_VISIBLE = 30;

export interface RepertoireFormProps {
  initialValue: RepertoireInput;
  submitLabel: string;
  onSubmit: (value: RepertoireInput, songIds: string[]) => Promise<void>;
  library?: SongSummary[];
  footer?: React.ReactNode;
}

export function RepertoireForm({
  initialValue,
  submitLabel,
  onSubmit,
  footer,
  library,
}: RepertoireFormProps) {
  const { colors } = useTheme();
  const [choosing, setChoosing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const candidates = useMemo(() => searchSongs(library ?? [], { text: search }), [library, search]);
  const [name, setName] = useState(initialValue.name);
  const [dateText, setDateText] = useState(formatIsoDate(initialValue.date));
  const [errors, setErrors] = useState<{ name?: string; date?: string }>({});
  const [saving, setSaving] = useState(false);

  const submitting = useRef(false);
  const dirty =
    name !== initialValue.name || dateText !== formatIsoDate(initialValue.date) || selected.length > 0;
  useDiscardGuard(dirty, () => submitting.current);

  const toggleSong = useCallback(
    (songId: string) =>
      setSelected((ids) => (ids.includes(songId) ? ids.filter((id) => id !== songId) : [...ids, songId])),
    [],
  );

  const submit = async () => {
    const date = dateText.trim() ? parseBrazilianDate(dateText) : null;
    const found = {
      name: name.trim() ? undefined : 'Informe um nome.',
      date: dateText.trim() && !date ? 'Use o formato DD/MM/AAAA.' : undefined,
    };
    setErrors(found);
    if (found.name || found.date) {
      setChoosing(false);
      return;
    }
    if (library && !choosing) {
      setChoosing(true);
      return;
    }
    submitting.current = true;
    setSaving(true);
    try {
      await onSubmit({ name: name.trim(), date }, selected);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  const today = new Date();
  const sunday = nextSunday(today);

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {choosing ? (
          <Button variant="ghost" label={'Voltar · ' + name} onPress={() => setChoosing(false)} />
        ) : (
          <>
            {library && <AppText variant="heading">1 de 2 · Dados do repertório</AppText>}
            <TextField
              label="Nome"
              value={name}
              onChangeText={setName}
              error={errors.name}
              placeholder="Ex.: Culto Domingo"
              maxLength={120}
              autoCapitalize="sentences"
            />
            {library && (
              <View style={styles.row}>
                {['Culto', 'Ensaio', 'Apresentação'].map((label) => (
                  <Chip key={label} label={label} selected={name === label} onPress={() => setName(label)} />
                ))}
              </View>
            )}
            <View style={styles.group}>
              <TextField
                label="Data (opcional)"
                value={dateText}
                onChangeText={(text) => {
                  const digits = text.replace(/\D/g, '').slice(0, 8);
                  setDateText(
                    [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/'),
                  );
                }}
                error={errors.date}
                placeholder="DD/MM/AAAA"
                keyboardType="number-pad"
                maxLength={10}
              />
              <View style={styles.row}>
                <Chip
                  label="Hoje"
                  selected={dateText === formatIsoDate(toIsoDate(today))}
                  onPress={() => setDateText(formatIsoDate(toIsoDate(today)))}
                />
                <Chip
                  label="Próximo domingo"
                  selected={dateText === formatIsoDate(toIsoDate(sunday))}
                  onPress={() => setDateText(formatIsoDate(toIsoDate(sunday)))}
                />
                {dateText ? <Chip label="Sem data" icon="close" onPress={() => setDateText('')} /> : null}
              </View>
              <AppText variant="caption" color="textMuted">
                A data ajuda a ordenar a lista de repertórios.
              </AppText>
            </View>
          </>
        )}{' '}
        {library && choosing && (
          <View style={styles.group}>
            <AppText variant="heading" accessibilityRole="header">
              {selected.length === 0
                ? '2 de 2 · Músicas'
                : `${selected.length} ${selected.length === 1 ? 'música escolhida' : 'músicas escolhidas'}`}
            </AppText>
            <AppText color="textMuted">Toque nas músicas na ordem em que vai tocar.</AppText>
            <SearchField value={search} onChangeText={setSearch} placeholder="Buscar na biblioteca" />
            <View style={styles.list}>
              {candidates.slice(0, MAX_VISIBLE).map((song) => (
                <PickSongRow
                  key={song.id}
                  song={song}
                  order={selected.indexOf(song.id)}
                  onToggle={toggleSong}
                />
              ))}
            </View>
            {candidates.length > MAX_VISIBLE && (
              <AppText color="textMuted">
                Mostrando {MAX_VISIBLE} de {candidates.length}. Busque para encontrar as outras.
              </AppText>
            )}
            {!candidates.length && (
              <AppText color="textMuted">Nenhuma música encontrada. Você pode adicionar depois.</AppText>
            )}
          </View>
        )}
        {footer}
      </ScrollView>
      <FormFooter>
        <Button
          label={
            library && !choosing
              ? 'Escolher músicas'
              : selected.length
                ? `Criar com ${selected.length} ${selected.length === 1 ? 'música' : 'músicas'}`
                : submitLabel
          }
          icon="checkmark"
          onPress={submit}
          loading={saving}
          disabled={!name.trim()}
        />
      </FormFooter>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  group: { gap: spacing.sm },
  /** The rows bring their own margin and go from edge to edge. */
  list: { marginHorizontal: -spacing.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
