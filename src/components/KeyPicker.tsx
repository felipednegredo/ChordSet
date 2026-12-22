import { StyleSheet, View } from 'react-native';

import { Chip } from './Chip';
import { SegmentedControl } from './SegmentedControl';
import { canonicalKey, MAJOR_KEYS, MINOR_KEYS, noteToSemitone, parseKey } from '../features/chords';
import { spacing } from '../theme';

export interface KeyPickerProps {
  value: string;
  onChange: (key: string) => void;
  /** Changing the key of a song never turns major into minor, so the toggle is left out. */
  keepMode?: boolean;
}

/** All 12 roots in two rows, plus an optional major/minor toggle. */
export function KeyPicker({ value, onChange, keepMode = false }: KeyPickerProps) {
  const parsed = parseKey(value);
  const minor = parsed?.minor ?? false;
  const root = parsed?.root ?? null;
  const rootSemitone = root ? noteToSemitone(root) : null;

  return (
    <View style={styles.container}>
      {keepMode ? null : (
        <SegmentedControl
          options={[
            { value: 'major', label: 'Maior' },
            { value: 'minor', label: 'Menor' },
          ]}
          value={minor ? 'minor' : 'major'}
          onChange={(mode) => onChange(canonicalKey(`${root ?? 'C'}${mode === 'minor' ? 'm' : ''}`))}
        />
      )}
      {[0, 6].map((first) => (
        <View key={first} style={styles.row}>
          {(minor ? MINOR_KEYS : MAJOR_KEYS).slice(first, first + 6).map((option, index) => (
            <Chip
              key={option}
              label={option}
              selected={first + index === rootSemitone}
              onPress={() => onChange(option)}
              size="key"
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.xs },
});
