import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../../theme';
import { partsOfContent } from '../songMap';
import { tapeColors } from './tapeColors';

/** The shape of a song in one line: each part takes as much tape as it has lines. */
export const SongTape = memo(function SongTape({ content }: { content: string }) {
  const { colors } = useTheme();
  const parts = useMemo(() => partsOfContent(content), [content]);
  if (parts.length < 2) return null;
  return (
    <View style={styles.tape} aria-hidden importantForAccessibility="no-hide-descendants">
      {parts.map((part) => {
        const { background, border } = tapeColors(part.kind, colors);
        return (
          <View
            key={part.section}
            style={[styles.part, { flexGrow: part.lines, backgroundColor: background, borderColor: border }]}
          />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  tape: { flexDirection: 'row', gap: 2, height: 6, maxWidth: 260, marginTop: 6 },
  part: { flexBasis: 0, minWidth: 4, borderWidth: 1 },
});
