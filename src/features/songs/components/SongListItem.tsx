import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { displayKey } from '../../chords';
import { KeyBadge } from './KeyBadge';
import { MatchLine } from './MatchLine';
import { SongTape } from './SongTape';
import { AppText, IconButton } from '../../../components';
import { spacing, useTheme } from '../../../theme';
import type { SongSummary } from '../../../types';

export interface SongListItemProps {
  song: SongSummary;
  onPress: (song: SongSummary) => void;
  /** Without it, the row has no star. */
  onToggleFavorite?: (song: SongSummary) => void;
}

export const SongListItem = memo(function SongListItem({
  song,
  onPress,
  onToggleFavorite,
}: SongListItemProps) {
  const { colors } = useTheme();
  const key = displayKey(song.currentKey, song.originalKey);
  return (
    <View style={[styles.row, { borderColor: colors.line }]}>
      <Pressable
        onPress={() => onPress(song)}
        accessibilityRole="button"
        accessibilityLabel={`${song.title}${song.artist ? `, ${song.artist}` : ''}, tom ${key}${song.capo ? `, capo ${song.capo}` : ''}${song.match ? `. Na letra: ${song.match.line}` : ''}`}
        style={({ pressed }) => [styles.main, pressed && { backgroundColor: colors.raised }]}
      >
        <KeyBadge musicalKey={key} capo={song.capo} />
        <View style={styles.text}>
          <AppText variant="bodyStrong" numberOfLines={2}>
            {song.title}
          </AppText>
          {song.match ? (
            <MatchLine match={song.match} />
          ) : song.artist ? (
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {song.artist}
            </AppText>
          ) : null}
          <SongTape content={song.content} />
        </View>
      </Pressable>
      {onToggleFavorite ? (
        <IconButton
          icon={song.favorite ? 'star' : 'star-outline'}
          color={song.favorite ? colors.chord : colors.textMuted}
          onPress={() => onToggleFavorite(song)}
          accessibilityLabel={`${song.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}: ${song.title}`}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, paddingRight: spacing.xs },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingLeft: spacing.lg,
    minHeight: 76,
  },
  text: { flex: 1, gap: spacing.xxs },
});
