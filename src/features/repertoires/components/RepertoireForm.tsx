import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, Chip, MAX_CONTENT_WIDTH, SearchField, TextField } from '../../../components';
import { formatIsoDate, nextSunday, parseBrazilianDate, toIsoDate } from '../../../services/dates';
import { spacing, useTheme } from '../../../theme';
import type { RepertoireInput, SongSummary } from '../../../types';
import { displayKey } from '../../chords';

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
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const query = search.trim().toLocaleLowerCase();
  const candidates = (library ?? []).filter((song) =>
    (song.title + ' ' + song.artist).toLocaleLowerCase().includes(query),
  );
  const [name, setName] = useState(initialValue.name);
  const [dateText, setDateText] = useState(formatIsoDate(initialValue.date));
  const [errors, setErrors] = useState<{ name?: string; date?: string }>({});
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const date = dateText.trim() ? parseBrazilianDate(dateText) : null;
    const found = {
      name: name.trim() ? undefined : 'Informe um nome.',
      date: dateText.trim() && !date ? 'Use o formato DD/MM/AAAA.' : undefined,
    };
    setErrors(found);
    if (found.name || found.date) return;
    setSaving(true);
    try {
      await onSubmit({ name: name.trim(), date }, selected);
    } finally {
      setSaving(false);
    }
  };

  const today = new Date();
  const sunday = nextSunday(today);

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.group}>
        <AppText variant="label" color="accent">
          {library ? '01 · Informações' : 'Informações'}
        </AppText>
        <AppText variant="title">Prepare sua próxima apresentação</AppText>
        <AppText color="textMuted">Dê um nome à lista e escolha uma data, se desejar.</AppText>
      </View>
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
            setDateText([digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/'));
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
      {library && (
        <View style={styles.group}>
          <AppText variant="label" color="accent">
            02 · Músicas
          </AppText>
          <AppText variant="title">{selected.length} selecionadas</AppText>
          <AppText color="textMuted">Toque para selecionar na ordem em que deseja tocar.</AppText>
          <SearchField value={search} onChangeText={setSearch} placeholder="Buscar na biblioteca" />
          {candidates.slice(0, 8).map((song) => {
            const order = selected.indexOf(song.id);
            return (
              <Pressable
                key={song.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: order >= 0 }}
                onPress={() =>
                  setSelected((ids) =>
                    ids.includes(song.id) ? ids.filter((id) => id !== song.id) : [...ids, song.id],
                  )
                }
                style={[
                  styles.song,
                  {
                    backgroundColor: colors.surface,
                    borderColor: order >= 0 ? colors.accent : colors.border,
                  },
                ]}
              >
                <AppText color={order >= 0 ? 'accent' : 'textMuted'} variant="heading">
                  {order >= 0 ? order + 1 : '+'}
                </AppText>
                <View style={{ flex: 1 }}>
                  <AppText variant="bodyStrong">{song.title}</AppText>
                  <AppText variant="caption" color="textMuted">
                    {song.artist}
                  </AppText>
                </View>
                <AppText color="accent">{displayKey(song.currentKey, song.originalKey)}</AppText>
              </Pressable>
            );
          })}
          {candidates.length > 8 && (
            <AppText color="textMuted">Busque pelo nome para encontrar mais músicas.</AppText>
          )}
          {!candidates.length && (
            <AppText color="textMuted">Nenhuma música encontrada. Você pode adicionar depois.</AppText>
          )}
          {selected.length > 0 && (
            <AppText color="textMuted">
              Ordem: {selected.map((id) => library.find((song) => song.id === id)?.title ?? '').join(' → ')}
            </AppText>
          )}
        </View>
      )}
      <Button
        label={
          selected.length
            ? `Criar com ${selected.length} ${selected.length === 1 ? 'música' : 'músicas'}`
            : submitLabel
        }
        icon="checkmark"
        onPress={submit}
        loading={saving}
        disabled={!name.trim()}
      />
      {footer}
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
  },
  group: { gap: spacing.sm },
  song: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 64,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
