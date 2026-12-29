import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText, ErrorState, Chip, MAX_CONTENT_WIDTH, SegmentedControl } from '../../../components';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { radius, spacing, useTheme } from '../../../theme';
import type { SongSummary } from '../../../types';
import { useSettings } from '../../settings/SettingsProvider';
import { ChordDiagram } from '../../songs/components/ChordDiagram';
import { SongListItem } from '../../songs/components/SongListItem';
import { formatChord, parseChord, type ParsedChord } from '../chord';
import { CHORD_INSTRUMENTS, getFingerings } from '../diagrams';
import { noteToSemitone } from '../notes';
import { chordNotes, isMinorQuality, MAJOR_KEYS, MINOR_KEYS } from '../spelling';

const QUALITIES = ['', 'm', '7', 'm7', '7M', '9', '7(9)', '4', '7(4)', '6', 'm6', 'm7(b5)', '°', '+', '5'];
const FIRST_CHORD: ParsedChord = { root: 'C', quality: '', bass: null };

/** The 12 roots, written as in the keys of the same mode: Db, but C#m. */
const rootsFor = (quality: string): string[] =>
  isMinorQuality(quality) ? MINOR_KEYS.map((key) => key.slice(0, -1)) : [...MAJOR_KEYS];

/** Every way to play a chord, and the songs of the library that use it. */
export function ChordDictionaryScreen() {
  const params = useLocalSearchParams<{ chord?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { songs } = useRepositories();
  const { settings, updateSettings } = useSettings();
  const [chord, setChord] = useState(() => parseChord(params.chord ?? '') ?? FIRST_CHORD);

  const symbol = formatChord(chord);
  const semitone = noteToSemitone(chord.root);
  const { data, error, reload } = useAsyncResource(
    useCallback(
      async () => ({ symbol, found: await songs.list({ text: symbol, field: 'chords' }) }),
      [songs, symbol],
    ),
  );
  // While the next search runs, the songs of the chord before are not of this one.
  const found = data?.symbol === symbol ? data.found : null;

  const openSong = useCallback(
    (song: SongSummary) => router.push({ pathname: '/song/[id]', params: { id: song.id } }),
    [router],
  );
  const chooseQuality = (quality: string) =>
    setChord({ root: rootsFor(quality)[semitone ?? 0], quality, bass: null });

  const fingerings = getFingerings(symbol, settings.chordInstrument);
  const notes = chordNotes(symbol);
  const qualities = QUALITIES.includes(chord.quality) ? QUALITIES : [chord.quality, ...QUALITIES];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.group}>
        {[0, 6].map((first) => (
          <View key={first} style={styles.roots}>
            {rootsFor(chord.quality)
              .slice(first, first + 6)
              .map((root, index) => (
                <Chip
                  key={root}
                  size="key"
                  label={root}
                  selected={first + index === semitone}
                  onPress={() => setChord({ ...chord, root, bass: null })}
                />
              ))}
          </View>
        ))}
      </View>

      <View accessibilityLabel="Tipo do acorde" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {qualities.map((quality) => (
          <Chip
            key={quality}
            label={quality || 'Maior'}
            selected={quality === chord.quality}
            onPress={() => chooseQuality(quality)}
          />
        ))}
      </View>

      <SegmentedControl
        options={CHORD_INSTRUMENTS.map(({ id, name }) => ({ value: id, label: name }))}
        value={settings.chordInstrument}
        onChange={(chordInstrument) => updateSettings({ chordInstrument })}
      />

      <View style={styles.group}>
        <View style={styles.name} accessible accessibilityRole="header" accessibilityLiveRegion="polite">
          <AppText variant="display" color="chord">
            {symbol}
          </AppText>
          <AppText color="textMuted">{notes.join(' ')}</AppText>
        </View>
        {fingerings.length > 0 ? (
          <View style={styles.shapes}>
            {fingerings.map((fingering, index) => (
              <View
                key={fingering.frets.join()}
                accessible
                accessibilityRole="image"
                accessibilityLabel={`Forma ${index + 1}, da corda mais grossa para a mais fina: ${fingering.frets
                  .map((fret) => (fret < 0 ? 'não toca' : fret === 0 ? 'solta' : `casa ${fret}`))
                  .join(', ')}`}
                style={[styles.shape, { backgroundColor: colors.surface, borderColor: colors.line }]}
              >
                <AppText variant="caption" color={index === 0 ? 'success' : 'textMuted'}>
                  {index === 0 ? 'Sugestão' : fingering.barre ? 'Pestana' : 'Sem pestana'}
                </AppText>
                <ChordDiagram fingering={fingering} leftHanded={settings.leftHanded} stringGap={14} />
              </View>
            ))}
          </View>
        ) : (
          <AppText color="textMuted">Este acorde não tem uma forma tocável neste instrumento.</AppText>
        )}
      </View>

      {error ? (
        <ErrorState message="Não foi possível buscar suas cifras." onRetry={reload} />
      ) : found ? (
        <View style={styles.group}>
          <AppText variant="heading" accessibilityRole="header">
            Nas suas cifras
          </AppText>
          {found.length > 0 ? (
            <View style={[styles.bleed, { borderTopColor: colors.line, borderTopWidth: 1 }]}>
              {found.map((song) => (
                <SongListItem key={song.id} song={song} onPress={openSong} />
              ))}
            </View>
          ) : (
            <AppText color="textMuted">Nenhuma usa {symbol} no tom em que está salva.</AppText>
          )}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  group: { gap: spacing.sm },
  roots: { flexDirection: 'row', gap: spacing.xs },
  bleed: { marginHorizontal: -spacing.lg },
  qualities: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  name: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: spacing.md },
  shapes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  shape: { padding: spacing.sm, borderRadius: radius.control, borderWidth: 1 },
});
