import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../../../components';
import { radius, spacing, useTheme } from '../../../theme';
import { getChordInstrument } from '../../chords';
import { adviseCapo, type CapoAdvice as Advice, type CapoAdviceInput, type CapoOption } from '../capoAdvisor';

export interface CapoAdviceProps extends CapoAdviceInput {
  onChange: (capo: number) => void;
}

const barreCount = ({ barres }: CapoOption) =>
  barres === 0 ? 'sem pestana' : `${barres} ${barres === 1 ? 'pestana' : 'pestanas'}`;

/** Frets where the hand makes fewer barres. The song sounds the same in all of them. */
export function CapoAdvice({ onChange, sheet, shapesKey, soundingKey, capo, instrument }: CapoAdviceProps) {
  const { colors } = useTheme();
  const [advice, setAdvice] = useState<Advice | null>(null);

  useEffect(() => {
    // The shapes of eight frets are searched the first time: the panel opens before that.
    const timer = setTimeout(
      () => setAdvice(adviseCapo({ sheet, shapesKey, soundingKey, capo, instrument })),
      0,
    );
    return () => clearTimeout(timer);
  }, [sheet, shapesKey, soundingKey, capo, instrument]);

  if (!advice) return null;
  return (
    <View style={styles.container}>
      <AppText variant="caption" color="textMuted">
        Mesmo som no {getChordInstrument(instrument).name.toLowerCase()}. Agora: {barreCount(advice.current)}.
      </AppText>
      <View style={styles.options}>
        {advice.best.map((option) => {
          const selected = option.capo === capo;
          const name = option.capo === 0 ? 'Sem capo' : `Capo ${option.capo}`;
          const color = selected ? colors.onTape : colors.text;
          return (
            <Pressable
              key={option.capo}
              onPress={() => onChange(option.capo)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${name}, formas em ${option.shapesKey}, ${barreCount(option)}`}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: selected ? colors.tape : pressed ? colors.raised : 'transparent',
                  borderColor: selected ? colors.tape : colors.control,
                },
              ]}
            >
              <AppText variant="label" style={{ color }}>
                {name}
              </AppText>
              <AppText variant="caption" align="center" style={{ color }}>
                formas em {option.shapesKey}
              </AppText>
              <AppText variant="caption" align="center" style={{ color }}>
                {barreCount(option)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, width: '100%', maxWidth: 480, alignSelf: 'center' },
  options: { flexDirection: 'row', gap: spacing.sm },
  option: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.control,
  },
});
