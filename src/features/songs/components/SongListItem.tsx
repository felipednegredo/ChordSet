import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { displayKey } from '../../chords';
import { KeyBadge } from './KeyBadge';
import { AppText, Icon, IconButton } from '../../../components';
import { radius, spacing, useTheme } from '../../../theme';
import type { SongSummary } from '../../../types';

export interface SongListItemProps {
  song: SongSummary;
  onPress: (song: SongSummary) => void;
  onToggleFavorite: (song: SongSummary) => void;
}

export const SongListItem = memo(function SongListItem({
  song,
  onPress,
  onToggleFavorite,
}: SongListItemProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <Pressable
        onPress={() => onPress(song)}
        accessibilityRole="button"
        accessibilityLabel={`${song.title}${song.artist ? `, ${song.artist}` : ''}, tom ${displayKey(song.currentKey, song.originalKey)}`}
        style={({ pressed }) => [styles.main, { opacity: pressed ? 0.6 : 1 }]}
      >
        <View style={[styles.artwork, { backgroundColor: colors.accentMuted }]}>
          <Icon name="musical-notes-outline" size={22} color={colors.accent} />
        </View>
        <View style={styles.text}>
          <AppText variant="bodyStrong" numberOfLines={2}>
            {song.title}
          </AppText>
          {song.artist ? (
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {song.artist}
            </AppText>
          ) : null}
        </View>
        <KeyBadge musicalKey={displayKey(song.currentKey, song.originalKey)} capo={song.capo} />
      </Pressable>
      <IconButton
        icon={song.favorite ? 'star' : 'star-outline'}
        color={song.favorite ? colors.accent : colors.textSubtle}
        onPress={() => onToggleFavorite(song)}
        accessibilityLabel={`${song.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}: ${song.title}`}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingLeft: spacing.md,
    minHeight: 72,
  },
  artwork: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: spacing.xs },
});
