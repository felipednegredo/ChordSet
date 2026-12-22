import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Button, IconButton } from '../../../components';
import { logError, toUserMessage } from '../../../services/errors';
import { radius, spacing, useTheme } from '../../../theme';
import type { TrashActions } from '../../../types';

export interface UndoDeleteBarProps {
  actions: TrashActions;
  onRestored: () => Promise<void>;
}

/**
 * Shown on a list right after something was deleted (`deletedId` route param).
 * It stays until dismissed: a timer would be too short for whoever is playing.
 */
export function UndoDeleteBar({ actions, onRestored }: UndoDeleteBarProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const { deletedId, deletedName } = useLocalSearchParams<{ deletedId?: string; deletedName?: string }>();
  if (!deletedId) return null;

  const close = () => router.setParams({ deletedId: undefined, deletedName: undefined });
  const undo = async () => {
    try {
      await actions.restore(deletedId);
      close();
      await onRestored();
    } catch (error) {
      logError('undoDelete', error);
      Alert.alert('Não foi possível desfazer', toUserMessage(error));
    }
  };

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.bar, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
    >
      <AppText style={styles.text} numberOfLines={2}>
        “{deletedName}” foi para a lixeira
      </AppText>
      <Button label="Desfazer" variant="ghost" onPress={undo} style={styles.undo} />
      <IconButton icon="close" onPress={close} accessibilityLabel="Fechar aviso" />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    paddingLeft: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  text: { flex: 1 },
  undo: { paddingHorizontal: spacing.md },
});
