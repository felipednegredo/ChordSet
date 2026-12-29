import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { spacing } from '../theme';

export interface ScreenHeaderProps {
  title: string;
  summary?: string;
  actions?: ReactNode;
}

/** Large in-content title used by the tab screens. */
export function ScreenHeader({ title, actions, summary }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.title}>
        <AppText variant="display" accessibilityRole="header">
          {title}
        </AppText>
        {summary ? (
          <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
            {summary}
          </AppText>
        ) : null}
      </View>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm, minHeight: 52 },
  title: { flexGrow: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
