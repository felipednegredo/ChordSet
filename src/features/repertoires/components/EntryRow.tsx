import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, IconButton } from '../../../components';
import { spacing, useTheme } from '../../../theme';
import type { RepertoireEntry } from '../../../types';
import { displayKey } from '../../chords';
import { KeyBadge } from '../../songs/components/KeyBadge';
import { SongTape } from '../../songs/components/SongTape';

export interface EntryRowProps {
  entry: RepertoireEntry;
  index: number;
  total: number;
  editing: boolean;
  onOpen: (entry: RepertoireEntry) => void;
  onOptions: (entry: RepertoireEntry) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (entry: RepertoireEntry) => void;
}

export const EntryRow = memo(function EntryRow({
  entry,
  index,
  total,
  editing,
  onOpen,
  onOptions,
  onMove,
  onRemove,
}: EntryRowProps) {
  const { colors } = useTheme();
  const key = displayKey(entry.key ?? entry.song.currentKey, entry.song.originalKey);
  const capo = entry.capo ?? entry.song.capo;
  const overridden = entry.key !== null || entry.capo !== null;
  const detail = [overridden && 'Tom só deste repertório', entry.song.artist].filter(Boolean).join(', ');

  return (
    <View style={[styles.row, { borderBottomColor: colors.line }]}>
      <Pressable
        onPress={() => (editing ? onOptions(entry) : onOpen(entry))}
        accessibilityRole="button"
        accessibilityLabel={`${index + 1}. ${entry.song.title}, tom ${key}`}
        accessibilityHint={editing ? 'Ajustar tom e capo' : 'Abrir cifra'}
        style={({ pressed }) => [styles.main, pressed && { backgroundColor: colors.raised }]}
      >
        <AppText color="textMuted" style={styles.number}>
          {index + 1}
        </AppText>
        <KeyBadge musicalKey={key} capo={capo} />
        <View style={styles.text}>
          <AppText variant="bodyStrong" numberOfLines={2}>
            {entry.song.title}
          </AppText>
          {detail && !editing ? (
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {detail}
            </AppText>
          ) : null}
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
          accessibilityLabel={`Ajustar tom e capo de ${entry.song.title}`}
        />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.xs,
    borderBottomWidth: 1,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingLeft: spacing.lg,
    minHeight: 76,
  },
  number: { width: 28 },
  text: { flex: 1, gap: spacing.xxs },
  actions: { flexDirection: 'row', alignItems: 'center' },
  action: { minWidth: 48 },
});
