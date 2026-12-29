import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { AppText, Button } from '../../../components';
import { useRepositories } from '../../../database/useRepositories';
import { formatIsoDate, toIsoDate } from '../../../services/dates';
import { logError, toUserMessage } from '../../../services/errors';
import { sanitizeSettings } from '../../settings/settings';
import { useSettings } from '../../settings/SettingsProvider';
import { openBackupFile, saveBackupFile } from '../backupFile';
import type { RestorePlan } from '../backupRepository';
import { loadBackupStatus, saveBackupStatus } from '../backupStatus';
import { type Backup, backupFileName, parseBackup, serializeBackup } from '../format';

const day = (iso: string) => formatIsoDate(toIsoDate(new Date(iso)));
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function describe(backup: Backup, plan: RestorePlan): string {
  const lines = [
    `Cópia de ${day(backup.createdAt)}`,
    '',
    plural(backup.practice?.length ?? 0, 'treino no arquivo', 'treinos no arquivo'),
    plural(plan.newSongs, 'cifra nova', 'cifras novas'),
    plural(plan.updatedSongs, 'cifra atualizada', 'cifras atualizadas'),
    plural(plan.keptSongs, 'cifra já está em dia', 'cifras já estão em dia'),
    plural(plan.newRepertoires, 'repertório novo', 'repertórios novos'),
    plural(plan.updatedRepertoires, 'repertório atualizado', 'repertórios atualizados'),
    '',
    'Os ajustes do aplicativo também voltam. Nenhuma cifra sua será apagada.',
  ];
  return lines.join('\n');
}

/** Save and restore a copy of everything, plus the way into the trash. */
export function BackupSection() {
  const router = useRouter();
  const { backup } = useRepositories();
  const { settings, updateSettings } = useSettings();
  const [busy, setBusy] = useState<'save' | 'open' | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState(() => loadBackupStatus().lastBackupAt);

  const run = async (kind: 'save' | 'open', failure: string, task: () => Promise<void>) => {
    setBusy(kind);
    try {
      await task();
    } catch (error) {
      logError(`backup:${kind}`, error);
      Alert.alert(failure, toUserMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run('save', 'Não foi possível salvar a cópia', async () => {
      const now = new Date();
      const data = await backup.read();
      const text = serializeBackup({ ...data, createdAt: now.toISOString(), settings });
      if (!(await saveBackupFile(backupFileName(now), text))) return;
      saveBackupStatus({ lastBackupAt: now.toISOString() });
      setLastBackupAt(now.toISOString());
      const songs = data.songs.filter((song) => song.deleted_at === null).length;
      Alert.alert(
        'Cópia salva',
        `${plural(songs, 'cifra guardada', 'cifras guardadas')} e ${data.practice?.length ?? 0} treinos na pasta escolhida.`,
      );
    });

  const restore = (data: Backup) =>
    run('open', 'Não foi possível restaurar', async () => {
      await backup.restore(data);
      updateSettings(sanitizeSettings(data.settings));
      Alert.alert('Cópia restaurada', 'Suas cifras e repertórios estão na biblioteca.');
    });

  const open = () =>
    run('open', 'Não foi possível abrir a cópia', async () => {
      const text = await openBackupFile();
      if (text === null) return;
      const data = parseBackup(text);
      Alert.alert('Restaurar cópia?', describe(data, await backup.plan(data)), [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Restaurar', onPress: () => void restore(data) },
      ]);
    });

  return (
    <>
      <AppText color="textMuted">
        {lastBackupAt
          ? `Última cópia em ${day(lastBackupAt)}.`
          : 'Nenhuma cópia feita neste aparelho. Sem ela, desinstalar o aplicativo apaga suas cifras.'}
      </AppText>
      <AppText variant="caption" color="textMuted">
        Inclui histórico, ofensiva e conquistas. Restaurar a mesma cópia não duplica treinos.
      </AppText>
      <Button
        label="Salvar cópia"
        icon="save-outline"
        onPress={save}
        loading={busy === 'save'}
        disabled={!!busy}
      />
      <Button
        label="Restaurar cópia"
        icon="folder-open-outline"
        variant="secondary"
        onPress={open}
        loading={busy === 'open'}
        disabled={!!busy}
      />
      <Button
        label="Abrir lixeira"
        icon="trash-outline"
        variant="ghost"
        onPress={() => router.push('/trash')}
      />
    </>
  );
}
