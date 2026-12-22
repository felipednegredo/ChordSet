import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppText } from './AppText';
import { spacing, useTheme } from '../theme';

export interface SwitchRowProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

/** On/off setting. The whole row is the target; the switch only shows the state. */
export function SwitchRow({ label, value, onChange }: SwitchRowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: colors.line },
        pressed && { backgroundColor: colors.raised },
      ]}
    >
      <AppText style={styles.label}>{label}</AppText>
      <View style={styles.passive} importantForAccessibility="no-hide-descendants" aria-hidden>
        <Switch
          value={value}
          trackColor={{ true: colors.control, false: colors.raised }}
          thumbColor={value ? colors.tape : colors.control}
          ios_backgroundColor={colors.raised}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: { flex: 1 },
  passive: { pointerEvents: 'none' },
});
