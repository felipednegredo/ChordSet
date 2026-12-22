import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { spacing, useTheme } from '../theme';

export interface DisclosureProps {
  title: string;
  /** What is set inside, so it can stay closed. */
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** Header that shows or hides optional fields. */
export function Disclosure({ title, summary, open, onToggle, children }: DisclosureProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { borderColor: colors.line }]}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={summary ? `${title}: ${summary}` : title}
        style={({ pressed }) => [styles.header, pressed && { backgroundColor: colors.raised }]}
      >
        <View style={styles.text}>
          <AppText variant="bodyStrong">{title}</AppText>
          {summary ? (
            <AppText variant="caption" color="textMuted">
              {summary}
            </AppText>
          ) : null}
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} color={colors.text} />
      </Pressable>
      {open ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderTopWidth: 1, borderBottomWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 68 },
  text: { flex: 1, gap: spacing.xxs },
  content: { gap: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.xl },
});
