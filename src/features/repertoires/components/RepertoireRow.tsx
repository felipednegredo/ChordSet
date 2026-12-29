import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon } from '../../../components';
import { toIsoDate, formatIsoDate, formatShortDate } from '../../../services/dates';
import { radius, spacing, useTheme } from '../../../theme';
import type { RepertoireSummary } from '../../../types';

export interface RepertoireRowProps {
  repertoire: RepertoireSummary;
  onPress: (repertoire: RepertoireSummary) => void;
}

export const RepertoireRow = memo(function RepertoireRow({ repertoire, onPress }: RepertoireRowProps) {
  const { colors } = useTheme();
  const { date, name, songCount } = repertoire;
  const [year, month, day] = date?.split('-') ?? [];
  const songs = songCount === 0 ? 'Nenhuma música' : songCount === 1 ? '1 música' : `${songCount} músicas`;

  return (
    <Pressable
      onPress={() => onPress(repertoire)}
      accessibilityRole="button"
      accessibilityLabel={[name, songs, date && formatIsoDate(date)].filter(Boolean).join(', ')}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: colors.line },
        pressed && { backgroundColor: colors.raised },
      ]}
    >
      <View style={[styles.date, { backgroundColor: colors.surface }]}>
        {date ? (
          <>
            <AppText variant="heading">{day}</AppText>
            <AppText variant="caption" color="textMuted">
              {formatShortDate(date).split(' ').pop() ?? month}
            </AppText>
          </>
        ) : (
          <Icon name="list-outline" size={26} color={colors.textMuted} />
        )}
      </View>
      <View style={styles.text}>
        <AppText variant="bodyStrong" numberOfLines={2}>
          {name}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {date === toIsoDate(new Date())
            ? 'Hoje · '
            : date
              ? `${formatShortDate(date).split(',')[0]} · ${year} · `
              : ''}
          {songs}
        </AppText>
      </View>
      <Icon name="chevron-forward" size={22} color={colors.textMuted} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 76,
    borderBottomWidth: 1,
  },
  date: {
    minWidth: 56,
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radius.control,
  },
  text: { flex: 1, gap: spacing.xxs },
});
