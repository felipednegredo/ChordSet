import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { spacing } from '../theme';

export interface ScreenHeaderProps {
  title: string;
  actions?: ReactNode;
}

/** Large in-content title used by the tab screens. */
export function ScreenHeader({ title, actions }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      <AppText variant="display" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52 },
  title: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
