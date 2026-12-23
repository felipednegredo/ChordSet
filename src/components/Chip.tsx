import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { radius, spacing, useTheme } from '../theme';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: IconName;
  /** `key` is the narrow cell of the key grid. */
  size?: 'md' | 'key';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Chip({ label, selected, onPress, icon, size = 'md', accessibilityLabel, style }: ChipProps) {
  const { colors } = useTheme();
  const fg = selected ? colors.onTape : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.chip,
        size === 'key' && styles.key,
        {
          backgroundColor: selected ? colors.tape : pressed ? colors.raised : 'transparent',
          borderColor: selected ? colors.tape : colors.control,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <AppText variant={size === 'key' ? 'heading' : 'label'} style={{ color: fg }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.control,
    borderWidth: 1,
  },
  key: { flex: 1, minWidth: 0, paddingHorizontal: 0 },
});
