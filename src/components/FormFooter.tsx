import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH } from './Screen';
import { spacing, useTheme } from '../theme';

/** Keeps the main action of a long form in reach. */
export function FormFooter({ children }: PropsWithChildren) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { borderTopColor: colors.line, paddingBottom: spacing.md + bottom }]}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: 1, paddingTop: spacing.md, paddingHorizontal: spacing.lg },
  inner: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
});
