import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '../../../components';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { nowIso } from '../../../services/dates';
import { radius, spacing, useTheme } from '../../../theme';
import { loadBackupStatus, REMINDER_SONGS, reminderStart, saveBackupStatus } from '../backupStatus';

/** Suggests a backup after a number of new songs; "Depois" waits for as many more. */
export function BackupReminder() {
  const router = useRouter();
  const { colors } = useTheme();
  const { songs } = useRepositories();
  const { data: count = 0, reload } = useAsyncResource(
    useCallback(() => songs.countCreatedAfter(reminderStart(loadBackupStatus())), [songs]),
  );
  if (count < REMINDER_SONGS) return null;

  return (
    <View style={[styles.box, { backgroundColor: colors.surface }]}>
      <AppText variant="bodyStrong">{count} cifras novas sem cópia de segurança</AppText>
      <View style={styles.actions}>
        <Button label="Salvar cópia" onPress={() => router.push('/settings')} />
        <Button
          label="Depois"
          variant="ghost"
          onPress={() => {
            saveBackupStatus({ snoozedAt: nowIso() });
            void reload();
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.control, padding: spacing.md, gap: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
