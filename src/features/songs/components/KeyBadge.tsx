import { StyleSheet, View } from 'react-native';

import { AppText } from '../../../components';
import { spacing } from '../../../theme';

export interface KeyBadgeProps {
  musicalKey: string;
  capo?: number | null;
}

/** Key at the start of a row, where the eye looks for it. */
export function KeyBadge({ musicalKey, capo }: KeyBadgeProps) {
  return (
    <View style={styles.badge} accessibilityLabel={`Tom ${musicalKey}${capo ? `, capo ${capo}` : ''}`}>
      <AppText variant="chord" color="chord" numberOfLines={1}>
        {musicalKey}
      </AppText>
      {capo ? (
        <AppText variant="caption" color="textMuted" numberOfLines={1}>
          capo {capo}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ badge: { width: 52, marginRight: spacing.xs } });
