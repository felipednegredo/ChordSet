import { memo, useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../../../components';
import { spacing, useTheme } from '../../../theme';
import type { SongPart } from '../songMap';
import { tapeColors } from './tapeColors';

export interface SectionMapProps {
  parts: SongPart[];
  /** `section` of the part being read. */
  current: number | null;
  onSelect: (section: number) => void;
}

/** Tape with the name of every part. One tap goes to the part; the current one is outlined. */
export const SectionMap = memo(function SectionMap({ parts, current, onSelect }: SectionMapProps) {
  const { colors } = useTheme();
  const scroll = useRef<ScrollView>(null);
  const positions = useRef<Record<number, number>>({});

  useEffect(() => {
    if (current === null) return;
    scroll.current?.scrollTo({ x: Math.max(0, (positions.current[current] ?? 0) - 72), animated: true });
  }, [current]);

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityLabel="Partes da música"
    >
      {parts.map(({ section, kind, label }) => {
        const { background, border, text } = tapeColors(kind, colors);
        const selected = section === current;
        return (
          <Pressable
            key={section}
            onPress={() => onSelect(section)}
            onLayout={(event) => {
              positions.current[section] = event.nativeEvent.layout.x;
            }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`Ir para ${label}`}
            style={[styles.outline, selected && { borderColor: colors.chord }]}
          >
            <View style={[styles.part, { backgroundColor: background, borderColor: border }]}>
              <AppText variant="tag" style={{ color: text }} numberOfLines={1}>
                {label}
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, flexGrow: 1 },
  outline: { borderWidth: 3, borderColor: 'transparent', height: 48 },
  part: {
    flex: 1,
    minWidth: 48,
    maxWidth: 180,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
