import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../../../components';
import { radius, spacing, useTheme } from '../../../theme';
import type { SongSummary } from '../../../types';
import { displayKey } from '../../chords';
import { KeyBadge } from '../../songs/components/KeyBadge';
import { MatchLine } from '../../songs/components/MatchLine';

export interface PickSongRowProps {
  song: SongSummary;
  /** Position in the choice, from 0; negative when not chosen. */
  order: number;
  /** The repertoire has this song already. */
  included?: boolean;
  onToggle: (songId: string) => void;
}

/** Song to choose for a repertoire. The number is the order in which it will be played. */
export const PickSongRow = memo(function PickSongRow({ song, order, included, onToggle }: PickSongRowProps) {
  const { colors } = useTheme();
  const selected = order >= 0;
  return (
    <Pressable
      onPress={() => onToggle(song.id)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[song.title, song.artist, included && 'já está no repertório']
        .filter(Boolean)
        .join(', ')}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: colors.line },
        pressed && { backgroundColor: colors.raised },
      ]}
    >
      <KeyBadge musicalKey={displayKey(song.currentKey, song.originalKey)} />
      <View style={styles.text}>
        <AppText variant="bodyStrong" numberOfLines={2}>
          {song.title}
        </AppText>
        {song.match && !included ? (
          <MatchLine match={song.match} />
        ) : song.artist || included ? (
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {[included && 'Já está no repertório', song.artist].filter(Boolean).join(', ')}
          </AppText>
        ) : null}
      </View>
      <View
        style={[
          styles.check,
          {
            borderColor: selected ? colors.tape : colors.control,
            backgroundColor: selected ? colors.tape : 'transparent',
          },
        ]}
      >
        {selected ? (
          <AppText variant="heading" color="onTape">
            {order + 1}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 68,
    borderBottomWidth: 1,
  },
  text: { flex: 1, gap: spacing.xxs, paddingRight: spacing.md },
  check: {
    width: 36,
    height: 36,
    borderRadius: radius.control,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
