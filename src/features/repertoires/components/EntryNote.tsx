import { StyleSheet, View } from 'react-native';

import { AppText, Icon } from '../../../components';
import { spacing, useTheme } from '../../../theme';

/** What was agreed for a song in this repertoire ("Entrar só com voz"). Nothing when there is no note. */
export function EntryNote({ note, large = false }: { note: string; large?: boolean }) {
  const { colors } = useTheme();
  if (!note) return null;
  return (
    <View style={styles.row} accessible accessibilityLabel={`Nota: ${note}`}>
      <Icon name="chatbox-ellipses-outline" size={large ? 20 : 16} color={colors.text} />
      <AppText variant={large ? 'bodyStrong' : 'label'} style={styles.text}>
        {note}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  text: { flex: 1 },
});
