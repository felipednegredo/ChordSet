import { StyleSheet, View } from 'react-native';

import { AppText } from '../../../components';
import { radius, spacing, useTheme } from '../../../theme';

export interface KeyBadgeProps {
  musicalKey: string;
  capo?: number | null;
}

/** Key at the start of a row, where the eye looks for it. */
export function KeyBadge({ musicalKey, capo }: KeyBadgeProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.badge, { backgroundColor: colors.surface }]}
      accessibilityLabel={`Tom ${musicalKey}${capo ? `, capo ${capo}` : ''}`}
    >
      <AppText variant="chord" color="chord" numberOfLines={1} adjustsFontSizeToFit>
        {musicalKey}
      </AppText>
      {capo ? (
        <AppText variant="caption" color="textMuted" numberOfLines={1} adjustsFontSizeToFit>
          capo {capo}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 56,
    minHeight: 52,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    marginRight: spacing.md,
  },
});
