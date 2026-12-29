import { memo, useState } from 'react';
import { Pressable, PanResponder, StyleSheet, View } from 'react-native';

import { AppText, Icon, Button, IconButton, KeyPicker } from '../../../components';
import { radius, spacing, useTheme } from '../../../theme';
import type { RepertoireEntry } from '../../../types';
import { displayKey } from '../../chords';
import { SongTape } from '../../songs/components/SongTape';
import { EntryNote } from './EntryNote';

export interface EntryRowProps {
  entry: RepertoireEntry;
  index: number;
  total: number;
  editing: boolean;
  /** The keys to choose from are open under the song. */
  choosingKey: boolean;
  onToggleKeys: (entry: RepertoireEntry) => void;
  /** null goes back to the key of the library. */
  onKeyChange: (entry: RepertoireEntry, key: string | null) => void;
  onOpen: (entry: RepertoireEntry) => void;
  onOptions: (entry: RepertoireEntry) => void;
  onMove: (index: number, direction: number) => void;
  onRemove: (entry: RepertoireEntry) => void;
}

export const EntryRow = memo(function EntryRow({
  entry,
  index,
  total,
  editing,
  choosingKey,
  onToggleKeys,
  onKeyChange,
  onOpen,
  onOptions,
  onMove,
  onRemove,
}: EntryRowProps) {
  const { colors } = useTheme();
  const [destination, setDestination] = useState<number | null>(null);
  const target = (dy: number) => Math.min(total - 1, Math.max(0, index + Math.round(dy / 78)));
  const drag = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => setDestination(index),
    onPanResponderMove: (_, g) => setDestination(target(g.dy)),
    onPanResponderTerminationRequest: () => false,
    onPanResponderTerminate: () => setDestination(null),
    onPanResponderRelease: (_, g) => {
      setDestination(null);
      const to = target(g.dy);
      if (to !== index) onMove(index, to - index);
    },
  });

  const key = displayKey(entry.key ?? entry.song.currentKey, entry.song.originalKey);
  const capo = entry.capo ?? entry.song.capo;
  const overridden = entry.key !== null || entry.capo !== null;
  const detail = [overridden && 'Tom só deste repertório', entry.song.artist].filter(Boolean).join(', ');

  return (
    <View style={{ borderBottomColor: colors.line, borderBottomWidth: 1 }}>
      <View style={styles.row}>
        {editing ? (
          <View
            {...drag.panHandlers}
            style={{ minWidth: 48, minHeight: 64, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="reorder-three" color={colors.textMuted} size={24} />
            <AppText color={destination === null ? 'textMuted' : 'success'}>
              {(destination ?? index) + 1}
            </AppText>
          </View>
        ) : (
          <AppText color="textMuted" style={styles.number} importantForAccessibility="no" aria-hidden>
            {index + 1}
          </AppText>
        )}
        {!editing && (
          <Pressable
            onPress={() => onToggleKeys(entry)}
            accessibilityRole="button"
            accessibilityState={{ expanded: choosingKey }}
            accessibilityLabel={`Tom ${key}${capo ? `, capo ${capo}` : ''}`}
            accessibilityHint="Mudar o tom só neste repertório"
            style={({ pressed }) => [
              styles.key,
              { borderColor: choosingKey ? colors.text : colors.control },
              pressed && { backgroundColor: colors.raised },
            ]}
          >
            <AppText variant="chord" color="chord" numberOfLines={1}>
              {key}
            </AppText>
            {capo ? (
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                capo {capo}
              </AppText>
            ) : null}
          </Pressable>
        )}{' '}
        <Pressable
          onPress={() => (editing ? onOptions(entry) : onOpen(entry))}
          accessibilityRole="button"
          accessibilityLabel={`${index + 1}. ${entry.song.title}, tom ${key}${entry.note ? `. Nota: ${entry.note}` : ''}`}
          accessibilityHint={editing ? 'Ajustar tom, capo e nota' : 'Abrir cifra'}
          style={({ pressed }) => [styles.main, pressed && { backgroundColor: colors.raised }]}
        >
          <View style={styles.text}>
            <AppText variant="bodyStrong" numberOfLines={2}>
              {entry.song.title}
            </AppText>
            {detail && !editing ? (
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                {detail}
              </AppText>
            ) : null}
            {editing ? null : <EntryNote note={entry.note} />}
            {editing ? null : <SongTape content={entry.song.content} />}
          </View>
        </Pressable>
        {editing ? (
          <View style={styles.actions}>
            <IconButton
              icon="arrow-up"
              style={styles.action}
              disabled={index === 0}
              onPress={() => onMove(index, -1)}
              accessibilityLabel={`Mover ${entry.song.title} para cima`}
            />
            <IconButton
              icon="arrow-down"
              style={styles.action}
              disabled={index === total - 1}
              onPress={() => onMove(index, 1)}
              accessibilityLabel={`Mover ${entry.song.title} para baixo`}
            />
            <IconButton
              icon="trash-outline"
              color={colors.danger}
              style={styles.action}
              onPress={() => onRemove(entry)}
              accessibilityLabel={`Remover ${entry.song.title} do repertório`}
            />
          </View>
        ) : (
          <IconButton
            icon="options-outline"
            color={colors.textMuted}
            onPress={() => onOptions(entry)}
            accessibilityLabel={`Ajustar tom, capo e nota de ${entry.song.title}`}
          />
        )}
      </View>
      {choosingKey ? (
        <View style={styles.keys}>
          <KeyPicker keepMode value={key} onChange={(next) => onKeyChange(entry, next)} />
          {entry.key !== null ? (
            <Button
              label={`Voltar ao tom da biblioteca (${displayKey(entry.song.currentKey, entry.song.originalKey)})`}
              variant="ghost"
              onPress={() => onKeyChange(entry, null)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingLeft: spacing.md,
    minHeight: 76,
  },
  number: { width: 28 },
  key: {
    width: 60,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.control,
  },
  keys: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.xs },
  text: { flex: 1, gap: spacing.xxs },
  actions: { flexDirection: 'row', alignItems: 'center' },
  action: { minWidth: 48 },
});
