import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, Chip, MAX_CONTENT_WIDTH, SearchField, TextField } from '../../../components';
import { formatIsoDate, nextSunday, parseBrazilianDate, toIsoDate } from '../../../services/dates';
import { radius, spacing, useTheme } from '../../../theme';
import type { RepertoireInput, SongSummary } from '../../../types';

export interface RepertoireFormProps {
  initialValue: RepertoireInput;
  submitLabel: string;
  onSubmit: (value: RepertoireInput, selected?: string[]) => Promise<void>;
  library?: SongSummary[];
  footer?: React.ReactNode;
}

export function RepertoireForm({ initialValue, submitLabel, onSubmit, footer, library }: RepertoireFormProps) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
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
        <AppText variant="title">{library ? 'Monte seu próximo repertório' : 'Detalhes do repertório'}</AppText>
        <AppText color="textMuted">Defina o evento e organize a sequência para tocar.</AppText>
      </View>
      <TextField
        label="Nome"
        value={name}
        onChangeText={setName}
        error={errors.name}
        placeholder="Ex.: Culto Domingo"
        maxLength={120}
      />
      {library && !name && (
        <View style={styles.row}>
          {['Culto', 'Ensaio', 'Show'].map((item) => <Chip key={item} label={item} onPress={() => setName(item)} />)}
        </View>
      )}
      <View style={styles.group}>
        <TextField
          label="Data (opcional)"
          value={dateText}
          onChangeText={setDateText}
          error={errors.date}
          placeholder="DD/MM/AAAA"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        <View style={styles.row}>
          <Chip label="Hoje" selected={dateText === formatIsoDate(toIsoDate(today))} onPress={() => setDateText(formatIsoDate(toIsoDate(today)))} />
          <Chip label="Próximo domingo" selected={dateText === formatIsoDate(toIsoDate(sunday))} onPress={() => setDateText(formatIsoDate(toIsoDate(sunday)))} />
          {dateText ? <Chip label="Sem data" icon="close" onPress={() => setDateText('')} /> : null}
        </View>
        <AppText variant="caption" color="textMuted">
          A data ajuda a ordenar a lista de repertórios.
        </AppText>
      </View>
      {library && (
        <View style={styles.group}>
          <AppText variant="heading">Músicas · {selected.length} selecionadas</AppText>
          <AppText variant="caption" color="textMuted">Toque na ordem em que deseja tocar. Você também pode adicionar depois.</AppText>
          <SearchField value={query} onChangeText={setQuery} placeholder="Buscar na biblioteca" />
          {library.filter((item) => (item.title + ' ' + item.artist).toLowerCase().includes(query.toLowerCase())).map((song) => {
            const index = selected.indexOf(song.id);
            return (
              <Pressable
                key={song.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: index >= 0 }}
                onPress={() => setSelected((current) => current.includes(song.id) ? current.filter((id) => id !== song.id) : [...current, song.id])}
                style={[styles.song, { backgroundColor: colors.surface, borderColor: index >= 0 ? colors.accent : colors.border }]}
              >
                <View style={{ flex: 1 }}>
                  <AppText variant="bodyStrong">{song.title}</AppText>
                  <AppText variant="caption" color="textMuted">{song.artist} · {song.currentKey}</AppText>
                </View>
                <AppText color="accent">{index >= 0 ? String(index + 1) : '+'}</AppText>
              </Pressable>
            );
          })}
          {!library.length && <AppText color="textMuted">Sua biblioteca está vazia.</AppText>}
        </View>
      )}
      <Button label={library && selected.length ? `Criar com ${selected.length} músicas` : submitLabel} icon="checkmark" onPress={submit} loading={saving} />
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
  song: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, minHeight: 56 },
  group: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
