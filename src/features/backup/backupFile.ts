import { Directory, File } from 'expo-file-system';

import { AppError } from '../../services/errors';

function pickerError(error: unknown): unknown {
  return /ActivityNotFound/.test(String(error))
    ? new AppError(
        'O seletor de arquivos do Android está desativado neste aparelho. Ative o aplicativo Arquivos nas configurações do sistema.',
      )
    : error;
}

/** Lets the person choose a folder (device, SD card or Drive) and writes the file there. False when cancelled. */
export async function saveBackupFile(name: string, text: string): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (/cancel/i.test(String((error as { code?: string }).code ?? error))) return false;
    throw pickerError(error);
  }
  const file = folder.createFile(name, 'application/octet-stream');
  file.write(text);
  // A copy that cannot be read back is worse than none.
  if ((await file.text()) !== text) {
    throw new AppError('O arquivo não foi gravado por inteiro. Escolha outra pasta e tente de novo.');
  }
  return true;
}

/** Text of the file chosen by the person, or null when cancelled. */
export async function openBackupFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' }).catch((error: unknown) => {
    throw pickerError(error);
  });
  return picked.canceled ? null : picked.result.text();
}
