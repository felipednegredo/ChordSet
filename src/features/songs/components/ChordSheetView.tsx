import { memo, useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { fonts, radius, spacing, useTheme } from '../../../theme';
import {
  type ChordSheet,
  chordText,
  isAnnotation,
  lyricsOnly,
  type PositionedChord,
  type PositionedMark,
  type SheetLine,
  type SheetSection,
  sortByColumn,
  toDisplayWords,
} from '../../chords';

export interface ChordSheetViewProps {
  sheet: ChordSheet;
  fontSize: number;
  showChords: boolean;
}

/** Below this, two columns leave room for only a few words each. */
const MIN_COLUMNS_WIDTH = 600;

const NBSP = ' ';

/** Keeps trailing spaces visible inside flex rows. */
function preserveSpaces(text: string): string {
  return text.replace(/ /g, NBSP);
}

/** Rebuilds a chord-only line keeping the original columns (at least one space apart). */
function layoutChordLine(chords: PositionedChord[], marks?: PositionedMark[]): string {
  let out = '';
  sortByColumn(chords, marks).forEach(({ text, column }) => {
    const padding = Math.max(out.length === 0 ? 0 : 1, column - out.length);
    out += ' '.repeat(padding) + text;
  });
  return out;
}

interface LineProps {
  line: SheetLine;
  fontSize: number;
  showChords: boolean;
}

const SheetLineView = memo(function SheetLineView({ line, fontSize, showChords }: LineProps) {
  const { colors } = useTheme();
  const chordSize = Math.round(fontSize * 0.88);
  const lyricStyle = { fontSize, lineHeight: Math.round(fontSize * 1.35), color: colors.text };
  const chordStyle = {
    fontSize: chordSize,
    lineHeight: Math.round(chordSize * 1.3),
    color: colors.chord,
    fontWeight: '700' as const,
  };

  switch (line.kind) {
    case 'empty':
      return <View style={{ height: Math.round(fontSize * 0.9) }} />;

    case 'label':
      return (
        <Text style={[styles.label, { color: colors.accent, fontSize: Math.max(12, fontSize * 0.7) }]}>
          {line.text.toUpperCase()}
        </Text>
      );

    case 'comment':
      return (
        <View style={[styles.comment, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={{ color: colors.textMuted, fontSize: fontSize * 0.8, fontStyle: 'italic' }}>
            {line.text}
          </Text>
        </View>
      );

    case 'tab':
      return (
        <Text style={{ fontFamily: fonts.mono, fontSize: fontSize * 0.75, color: colors.text }}>
          {line.text || NBSP}
        </Text>
      );

    case 'chords':
      if (!showChords) return null;
      return (
        <Text
          style={[chordStyle, { fontFamily: fonts.mono }]}
          accessibilityLabel={`Acordes ${line.chords.map((c) => c.chord).join(', ')}`}
        >
          {layoutChordLine(line.chords, line.marks)}
        </Text>
      );

    case 'lyrics': {
      const hasChord = line.segments.some((s) => s.chord !== null);
      if (!showChords || !hasChord) {
        return <Text style={lyricStyle}>{lyricsOnly(line.segments) || NBSP}</Text>;
      }
      const words = toDisplayWords(line.segments);
      return (
        // One stop per line for screen readers: words are split at the chords only visually.
        <View
          style={styles.wrapRow}
          accessible
          accessibilityLabel={`${lyricsOnly(line.segments).replace(/\s+/g, ' ').trim()}. Acordes ${line.segments
            .flatMap(({ chord }) => (chord === null || isAnnotation(chord) ? [] : [chord]))
            .join(', ')}`}
        >
          {words.map((word, wordIndex) => (
            <View key={wordIndex} style={styles.word}>
              {word.map((token, tokenIndex) => (
                <View key={tokenIndex}>
                  {token.chord === null ? null : (
                    <Text style={[chordStyle, styles.chordGap]}>{chordText(token.chord)}</Text>
                  )}
                  <Text style={lyricStyle}>{preserveSpaces(token.text) || NBSP}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      );
    }
  }
});

function SectionView({ section, fontSize, showChords }: { section: SheetSection } & Omit<LineProps, 'line'>) {
  const { colors } = useTheme();
  const highlighted = section.kind === 'chorus';
  return (
    <View
      style={[
        styles.section,
        highlighted && { borderLeftColor: colors.accent, borderLeftWidth: 3, paddingLeft: spacing.md },
      ]}
    >
      {section.label ? (
        <Text style={[styles.label, { color: colors.accent, fontSize: Math.max(12, fontSize * 0.7) }]}>
          {section.label.toUpperCase()}
        </Text>
      ) : null}
      {section.lines.map((line, index) => (
        <SheetLineView key={index} line={line} fontSize={fontSize} showChords={showChords} />
      ))}
    </View>
  );
}

/** Renders a parsed chord sheet. Lyrics and chords are the main element of the screen. */
export const ChordSheetView = memo(function ChordSheetView({
  sheet,
  fontSize,
  showChords,
}: ChordSheetViewProps) {
  const { width } = useWindowDimensions();
  const pages = useMemo(() => {
    const result: SheetSection[][][] = [[[]]];
    for (const section of sheet.sections) {
      if (section.breakBefore === 'new_page') result.push([[]]);
      const page = result[result.length - 1];
      if (section.breakBefore === 'column_break') page.push([]);
      page[page.length - 1].push(section);
    }
    return result;
  }, [sheet]);
  return (
    <View style={styles.sheet}>
      {pages.map((page, i) => (
        <View key={i} style={[styles.page, width >= MIN_COLUMNS_WIDTH && styles.sideBySide]}>
          {page.map((column, j) => (
            <View key={j} style={[styles.column, width >= MIN_COLUMNS_WIDTH && styles.shared]}>
              {column.map((section, k) => (
                <SectionView key={k} section={section} fontSize={fontSize} showChords={showChords} />
              ))}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  sheet: { gap: spacing.xs },
  page: { gap: spacing.xs },
  sideBySide: { flexDirection: 'row', gap: spacing.md },
  column: { gap: spacing.xs },
  shared: { flex: 1, minWidth: 0 },
  section: { marginBottom: spacing.sm, borderRadius: radius.sm },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: spacing.xxs },
  word: { flexDirection: 'row', alignItems: 'flex-end' },
  chordGap: { paddingRight: 6 },
  label: { fontWeight: '800', letterSpacing: 1.2, marginTop: spacing.sm, marginBottom: spacing.xs },
  comment: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    marginVertical: spacing.xs,
  },
});
