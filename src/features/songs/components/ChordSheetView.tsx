import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { fonts, spacing, useTheme } from '../../../theme';
import {
  type ChordSheet,
  chordText,
  isAnnotation,
  lyricsOnly,
  type SectionKind,
  type SheetLine,
  type SheetSection,
  sortByColumn,
  toDisplayWords,
} from '../../chords';
import { chordSpacing, chordWidth } from '../chordLayout';
import { tapeColors } from './tapeColors';

export interface ChordSheetViewProps {
  sheet: ChordSheet;
  fontSize: number;
  showChords: boolean;
  /** Text shown in place of a chord. Taps still give the chord itself. */
  chordLabel?: (chord: string) => string;
  /** A chord was tapped. */
  onChordPress: (chord: string) => void;
  /** Receives the view of each section, by its position in `sheet.sections`. */
  sectionRef: (section: number, view: View | null) => void;
}

/** Below this, two columns leave room for only a few words each. */
const MIN_COLUMNS_WIDTH = 600;

/** Space on the right of a line that a chord may use: the margin of the page and between columns. */
const MARGIN = 20;

const NBSP = '\u00a0';

/** Keeps trailing spaces visible inside flex rows. */
function preserveSpaces(text: string): string {
  return text.replace(/ /g, NBSP);
}

interface LineProps {
  line: SheetLine;
  fontSize: number;
  showChords: boolean;
  chordLabel?: (chord: string) => string;
  onChordPress: (chord: string) => void;
}

/** Name of a part on its piece of tape, in the same colours as the song map. */
function SectionTag({ kind, label, fontSize }: { kind: SectionKind; label: string; fontSize: number }) {
  const { colors } = useTheme();
  const { background, border, text } = tapeColors(kind, colors);
  const size = Math.max(15, Math.round(fontSize * 0.85));
  return (
    <View style={[styles.tag, { backgroundColor: background, borderColor: border }]}>
      <Text
        accessibilityRole="header"
        style={{ fontFamily: fonts.condensedSemi, fontSize: size, lineHeight: size * 1.3, color: text }}
      >
        {label}
      </Text>
    </View>
  );
}

const SheetLineView = memo(function SheetLineView({
  line,
  fontSize,
  showChords,
  chordLabel = chordText,
  onChordPress,
}: LineProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const lyricStyle = {
    fontFamily: fonts.text,
    fontSize,
    lineHeight: Math.round(fontSize * 1.35),
    color: colors.text,
  };
  const chordHeight = Math.round(fontSize * 1.2);
  const chordStyle = {
    fontFamily: fonts.condensed,
    fontSize,
    lineHeight: chordHeight,
    color: colors.chord,
  };
  /** Text grows with the system font size; widths given in dp have to follow. */
  const em = fontSize * fontScale;

  switch (line.kind) {
    case 'empty':
      return <View style={{ height: Math.round(fontSize * 0.9) }} />;

    case 'label':
      return <SectionTag kind="tab" label={line.text} fontSize={fontSize} />;

    case 'comment':
      return (
        <Text
          style={[
            styles.comment,
            {
              fontFamily: fonts.text,
              color: colors.textMuted,
              fontSize: fontSize * 0.85,
              lineHeight: fontSize * 1.2,
            },
          ]}
        >
          {line.text}
        </Text>
      );

    case 'tab':
      return (
        <Text style={{ fontFamily: fonts.mono, fontSize: fontSize * 0.75, color: colors.text }}>
          {line.text || NBSP}
        </Text>
      );

    case 'chords': {
      if (!showChords) return null;
      const items = sortByColumn(line.chords, line.marks);
      return (
        <View
          style={styles.chordLine}
          accessible
          accessibilityLabel={`Acordes ${line.chords.map((c) => chordLabel(c.chord)).join(', ')}`}
        >
          {items.map(({ text, column, isChord }, index) => {
            const next = items[index + 1];
            // Chords far apart in the text stay far apart, without its exact columns.
            const spaces = next ? Math.max(1, next.column - column - text.length) : 0;
            return (
              <Text
                key={index}
                onPress={isChord ? () => onChordPress(text) : undefined}
                style={[
                  chordStyle,
                  !isChord && { color: colors.textMuted },
                  { marginRight: spaces * 0.45 * em },
                ]}
              >
                {isChord ? chordLabel(text) : text}
              </Text>
            );
          })}
        </View>
      );
    }

    case 'lyrics': {
      const hasChord = line.segments.some((s) => s.chord !== null);
      if (!showChords || !hasChord) {
        return <Text style={lyricStyle}>{lyricsOnly(line.segments) || NBSP}</Text>;
      }
      const words = toDisplayWords(line.segments);
      const extra = chordSpacing(words, MARGIN / em, chordLabel);
      return (
        // One stop per line for screen readers: words are split at the chords only visually.
        <View
          style={styles.wrapRow}
          accessible
          accessibilityLabel={`${lyricsOnly(line.segments).replace(/\s+/g, ' ').trim()}. Acordes ${line.segments
            .flatMap(({ chord }) => (chord === null || isAnnotation(chord) ? [] : [chordLabel(chord)]))
            .join(', ')}`}
        >
          {words.map((word, wordIndex) => (
            <View key={wordIndex} style={styles.word}>
              {word.map(({ chord, text }, tokenIndex) => (
                <View key={tokenIndex} style={{ paddingRight: extra[wordIndex][tokenIndex] * em }}>
                  {chord === null ? null : (
                    <View style={{ height: chordHeight * fontScale }}>
                      <Pressable
                        onPress={() => onChordPress(chord)}
                        disabled={isAnnotation(chord)}
                        hitSlop={{ top: 6, bottom: 10, left: 6, right: 6 }}
                        style={[styles.chord, { width: Math.ceil(chordWidth(chordLabel(chord)) * em) + 4 }]}
                      >
                        <Text
                          numberOfLines={1}
                          ellipsizeMode="clip"
                          style={[chordStyle, isAnnotation(chord) && { color: colors.textMuted }]}
                        >
                          {chordLabel(chord)}
                        </Text>
                      </Pressable>
                    </View>
                  )}
                  <Text style={lyricStyle}>{preserveSpaces(text) || NBSP}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      );
    }
  }
});

interface SectionProps extends Omit<LineProps, 'line'> {
  section: SheetSection;
  index: number;
  sectionRef: ChordSheetViewProps['sectionRef'];
}

/** The space between parts is the same however many blank lines the text has there. */
function withoutTrailingBlanks(lines: SheetLine[]): SheetLine[] {
  let end = lines.length;
  while (end > 0 && lines[end - 1].kind === 'empty') end -= 1;
  return lines.slice(0, end);
}

function SectionView({ section, index, sectionRef, ...line }: SectionProps) {
  return (
    <View
      ref={(view) => sectionRef(index, view)}
      collapsable={false}
      style={{ marginBottom: Math.round(line.fontSize * 0.8) }}
    >
      {section.label ? (
        <SectionTag kind={section.kind} label={section.label} fontSize={line.fontSize} />
      ) : null}
      {withoutTrailingBlanks(section.lines).map((content, i) => (
        <SheetLineView key={i} line={content} {...line} />
      ))}
    </View>
  );
}

/** Renders a parsed chord sheet. Lyrics and chords are the main element of the screen. */
export const ChordSheetView = memo(function ChordSheetView({ sheet, ...rest }: ChordSheetViewProps) {
  const { width } = useWindowDimensions();
  const pages = useMemo(() => {
    const result: { section: SheetSection; index: number }[][][] = [[[]]];
    sheet.sections.forEach((section, index) => {
      if (section.breakBefore === 'new_page') result.push([[]]);
      const page = result[result.length - 1];
      if (section.breakBefore === 'column_break') page.push([]);
      page[page.length - 1].push({ section, index });
    });
    return result;
  }, [sheet]);
  return (
    <View style={styles.sheet}>
      {pages.map((page, i) => (
        <View key={i} style={[styles.page, width >= MIN_COLUMNS_WIDTH && styles.sideBySide]}>
          {page.map((column, j) => (
            <View key={j} style={[styles.column, width >= MIN_COLUMNS_WIDTH && styles.shared]}>
              {column.map(({ section, index }) => (
                <SectionView key={index} section={section} index={index} {...rest} />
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
  sideBySide: { flexDirection: 'row', gap: spacing.xl },
  column: { gap: spacing.xs },
  shared: { flex: 1, minWidth: 0 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: spacing.xs },
  word: { flexDirection: 'row', alignItems: 'flex-end' },
  chord: { position: 'absolute', left: 0, top: 0 },
  chordLine: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.xs },
  tag: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  comment: { marginVertical: spacing.xs },
});
