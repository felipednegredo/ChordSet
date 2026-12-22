import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from './Icon';
import { radius, TOUCH_TARGET, useTheme } from '../theme';

export interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'plain' | 'outlined' | 'primary';
  size?: number;
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'plain',
  size = 24,
  color,
  disabled,
  style,
}: IconButtonProps) {
  const { colors } = useTheme();
  const primary = variant === 'primary';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: primary ? colors.tape : pressed ? colors.raised : 'transparent',
          borderColor: variant === 'outlined' ? colors.control : 'transparent',
          opacity: disabled ? 0.45 : pressed && primary ? 0.8 : 1,
        },
        style,
      ]}
    >
      <Icon name={icon} size={size} color={color ?? (primary ? colors.onTape : colors.text)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: radius.control,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
